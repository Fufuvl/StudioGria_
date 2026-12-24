import { NextResponse } from "next/server";
import { checkBotId } from "botid/server";
import {
  spamDegerlendir,
  originGecerliMi,
  hizSiniriAsildiMi,
  istekAnahtari,
  telefonNormalize,
  cepNumarasiMi,
  type LeadAlanlari,
} from "./spam-filtresi";
import { biletDogrula } from "./bilet";

export const runtime = "nodejs";

// Formdan gelen lead'i e-posta olarak iletir.
// Amac: WhatsApp penceresi acilmasa ya da ziyaretci mesaji gondermese bile
// form verisinin kaybolmamasi.
//
// Spam korumasi icin bkz. spam-filtresi.ts. Bot oldugu anlasilan gonderimlerde
// istemciye basarili yanit doner ama e-posta gonderilmez ve "sayilir" alani
// false gelir; boylece bot engellendigini fark etmez, Meta Pixel de tetiklenmez.
//
// Gerekli ortam degiskenleri (Vercel > Settings > Environment Variables):
//   RESEND_API_KEY   Resend panelinden alinan API anahtari
//   LEAD_MAIL_TO     Bildirimin dusecegi adres (varsayilan hello@studiogria.com)
//   LEAD_MAIL_FROM   Gonderen adres; domain dogrulanana kadar onboarding@resend.dev

type LeadPayload = LeadAlanlari & { bilet?: unknown };

// reply_to basligina yalnizca kesin bicimi dogru bir adres konur.
// Bosluk ya da satir sonu tasiyan deger baslik enjeksiyonu denemesidir.
const EPOSTA_BICIMI = /^[^\s@<>",;:]+@[^\s@<>",;:]+\.[a-zA-Z]{2,}$/;

function temizle(deger: unknown, maxUzunluk = 500) {
  if (typeof deger !== "string") return "";
  return deger.trim().slice(0, maxUzunluk);
}

function satir(baslik: string, deger: string) {
  if (!deger) return "";
  return `<p style="margin:0 0 8px"><strong>${baslik}:</strong> ${deger}</p>`;
}

// HTML e-postaya kullanici metni gomulurken etiket enjeksiyonunu engeller
function kacir(metin: string) {
  return metin
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Bota basarili gorunen yanit: e-posta gonderilmez, donusum sayilmaz
function sessizRet() {
  return NextResponse.json({ ok: true, sayilir: false });
}

export async function POST(request: Request) {
  // 1. Istek gercekten sitemizden mi geliyor
  if (!originGecerliMi(request)) {
    console.warn(
      "[lead] gecersiz origin:",
      request.headers.get("origin"),
      request.headers.get("referer")
    );
    return sessizRet();
  }

  // 2. Vercel BotID: tarayici parmak izi ve davranis sinyalleriyle gorunmez
  // bot dogrulamasi. Ziyaretciye hicbir ek adim yuklemez.
  // Karar burada verilmez: gizlilik eklentisi kullanan gercek ziyaretci de bot
  // sanilabilir, bu yuzden once cep numarasi birakip birakmadigina bakilir.
  let otomatikIstemci = false;
  try {
    otomatikIstemci = (await checkBotId()).isBot;
  } catch (hata) {
    // BotID ulasilamazsa lead kaybetmemek icin akisa devam edilir;
    // diger katmanlar (bilet, honeypot, icerik puanlamasi) yerinde kalir.
    console.error("[lead] BotID kontrolu yapilamadi:", hata);
  }

  let veri: LeadPayload;
  try {
    veri = await request.json();
  } catch {
    return NextResponse.json({ ok: false, hata: "gecersiz istek" }, { status: 400 });
  }

  const kaynak = temizle(veri.kaynak, 60) || "Bilinmiyor";
  const adSoyad = temizle(veri.adSoyad, 120);
  const telefon = temizle(veri.telefon, 40);
  const eposta = temizle(veri.eposta, 160);
  const sektor = temizle(veri.sektor, 120);
  const hedef = temizle(veri.hedef, 300);
  const konu = temizle(veri.konu, 160);
  const mesaj = temizle(veri.mesaj, 2000);
  // Reklam kaynagi: istemcinin oturumdan okudugu UTM / fbclid ozeti
  const atif = temizle((veri as { atif?: unknown }).atif, 400);

  if (otomatikIstemci && !cepNumarasiMi(telefon)) {
    console.warn("[lead] BotID otomatik istemci tespit etti");
    return sessizRet();
  }

  // Ad ya da iletisim bilgisi yoksa kaydedilecek bir lead yok demektir
  if (!adSoyad && !telefon && !mesaj) {
    return NextResponse.json({ ok: false, hata: "bos form" }, { status: 400 });
  }

  // 3. Imzali form bileti: sureyi istemcinin beyanindan degil sunucunun
  // urettigi zaman damgasindan okur, ayrica bileti tek kullanimlik yapar.
  const bilet = biletDogrula((veri as { bilet?: unknown }).bilet);

  // 4. Spam degerlendirmesi
  const filtre = spamDegerlendir({
    kaynak,
    adSoyad,
    telefon,
    eposta,
    sektor,
    hedef,
    konu,
    mesaj,
    website: typeof veri.website === "string" ? veri.website : undefined,
    sureSaniye: typeof veri.sureSaniye === "number" ? veri.sureSaniye : undefined,
    biletDurumu: bilet.durum,
  });

  if (filtre.karar === "reddedildi") {
    console.warn(
      `[lead] spam engellendi (puan ${filtre.puan}): ${filtre.sebepler.join(", ")} | ad: ${adSoyad} | tel: ${telefon}`
    );
    return sessizRet();
  }

  // 5. Hiz siniri: ayni kaynaktan seri gonderim
  if (hizSiniriAsildiMi(istekAnahtari(request, eposta), Date.now())) {
    console.warn(`[lead] hiz siniri asildi | ad: ${adSoyad} | tel: ${telefon}`);
    return sessizRet();
  }

  if (otomatikIstemci) filtre.sebepler.push("tarayıcı otomatik istemci gibi göründü");
  const supheli = filtre.karar === "supheli" || otomatikIstemci;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    // Anahtar tanimli degilse formu bozmamak icin sessizce basarili doneriz,
    // sunucu gunlugune dusen bu satir kurulumun eksik oldugunu gosterir.
    console.warn("[lead] RESEND_API_KEY tanimli degil, e-posta gonderilemedi");
    return NextResponse.json({ ok: false, hata: "eposta yapilandirilmamis" }, { status: 200 });
  }

  const gonderen = process.env.LEAD_MAIL_FROM || "Studio Gria <onboarding@resend.dev>";
  const alici = process.env.LEAD_MAIL_TO || "hello@studiogria.com";

  const zaman = new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date());

  const supheNotu = supheli
    ? `<p style="margin:0 0 16px;padding:10px 12px;background:#fff4e5;border-left:3px solid #d98324;font-size:13px;color:#7a4a10">
         <strong>Göz at:</strong> bu gönderim otomatik olabilir, gerçek müşteri de olabilir.
         Sebep: ${kacir(filtre.sebepler.join(", "))}.
       </p>`
    : "";

  // Tek dokunusla donus: ilk cevap ne kadar erken giderse gorusme o kadar kolay
  // baslar. Metin hazir gelir, gondermeden once degistirilebilir.
  const numara = telefonNormalize(telefon);
  const ilkMesaj =
    "Merhabalar, Studio Gria'dan yazıyorum. Sitemizden bıraktığınız talebi aldık, teşekkür ederiz. " +
    "Size doğru bilgi verebilmem için işletmenizin Instagram adresini ya da web sitesini paylaşabilir misiniz? " +
    "Dilerseniz bugün kısa bir telefon görüşmesi de yapabiliriz, hangi saat uygun olur?";
  const dugme =
    "display:inline-block;padding:12px 18px;margin:0 8px 8px 0;border-radius:8px;font-size:15px;font-weight:bold;text-decoration:none;color:#ffffff;";
  const dugmeler = numara
    ? `<p style="margin:0 0 16px">
        ${cepNumarasiMi(telefon) ? `<a href="https://wa.me/${numara}?text=${encodeURIComponent(ilkMesaj)}" style="${dugme}background-color:#1f8f4e">WhatsApp'tan yaz</a>` : ""}
        <a href="tel:+${numara}" style="${dugme}background-color:#2e2a6b">Ara</a>
      </p>`
    : "";

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;max-width:560px">
      <h2 style="margin:0 0 4px;font-size:18px">Yeni lead: ${kacir(kaynak)}</h2>
      <p style="margin:0 0 16px;color:#666;font-size:13px">${zaman}</p>
      ${supheNotu}
      ${dugmeler}
      ${satir("Ad Soyad", kacir(adSoyad))}
      ${satir("Telefon", kacir(telefon))}
      ${satir("E-posta", kacir(eposta))}
      ${satir("Sektör", kacir(sektor))}
      ${satir("Hedef", kacir(hedef))}
      ${satir("Konu", kacir(konu))}
      ${satir("Mesaj", kacir(mesaj))}
      ${satir("Kaynak", kacir(atif || "Doğrudan / organik (UTM yok)"))}
      <p style="margin:16px 0 0;color:#666;font-size:12px">
        studiogria.com formundan otomatik olarak gönderildi.
      </p>
    </div>
  `;

  const baslik = `${supheli ? "[SUPHELI] " : ""}Yeni lead: ${adSoyad || telefon || kaynak}${sektor || konu ? " · " + (sektor || konu) : ""}`;

  try {
    const yanit = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: gonderen,
        to: [alici],
        subject: baslik,
        html,
        // Musteri e-postasini birakti ise bildirime dogrudan yanit verilebilir
        ...(EPOSTA_BICIMI.test(eposta) ? { reply_to: eposta } : {}),
      }),
    });

    if (!yanit.ok) {
      const detay = await yanit.text();
      console.error("[lead] Resend hatasi:", yanit.status, detay);
      return NextResponse.json({ ok: false, hata: "eposta gonderilemedi" }, { status: 502 });
    }

    // Supheli gonderimler posta kutusuna duser ama reklam donusumu olarak sayilmaz
    return NextResponse.json({ ok: true, sayilir: !supheli });
  } catch (hata) {
    console.error("[lead] beklenmeyen hata:", hata);
    return NextResponse.json({ ok: false, hata: "sunucu hatasi" }, { status: 500 });
  }
}
