import { atifOku } from "./atif";
import { ga4Olay } from "./meta-pixel";

// Form gönderimlerinin ortak akışı:
// 1. Veri sunucuya kaydedilir (e-posta bildirimi)
// 2. WhatsApp açılır
// Kayıt isteği beklenmeden gönderilir, böylece WhatsApp penceresi kullanıcı
// tıklamasının hemen ardından açılır ve tarayıcı engeline takılmaz.
//
// Her gönderim iki bot tuzağı alanı taşır: görünmez honeypot (website) ve
// formun doldurulma süresi (sureSaniye). Değerlendirmeyi sunucu yapar.

export type LeadVerisi = {
  kaynak: string;
  adSoyad?: string;
  telefon?: string;
  eposta?: string;
  sektor?: string;
  hedef?: string;
  konu?: string;
  mesaj?: string;
  website?: string;
  sureSaniye?: number;
  bilet?: string;
  atif?: string;
};

// Sunucunun yanıtı:
//   ok      istek sorunsuz tamamlandı mı
//   sayilir gerçek bir lead mi (spam filtresine takılan gönderimlerde false)
export type LeadYaniti = { ok: boolean; sayilir: boolean };

// Kaydı başlatır ve sonucu döndürür. Çağıran taraf sonucu beklemeden
// WhatsApp'ı açabilir, sonra dönen sözü Meta Pixel kararı için kullanabilir.
// ok:false dönerse (anahtar tanımsız, sunucu hatası, ağ sorunu) çağıran taraf
// WhatsApp yedeğine düşebilir; lead hiçbir durumda kaybolmaz.
export async function leadKaydetVeBekle(veri: LeadVerisi): Promise<LeadYaniti> {
  try {
    const yanit = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Reklam kaynagi (UTM, fbclid) her formda otomatik eklenir
      body: JSON.stringify({ ...veri, atif: veri.atif ?? atifOku() }),
      keepalive: true,
    });
    const govde = await yanit.json().catch(() => null);
    const ok = Boolean(yanit.ok && govde && govde.ok);
    // sayilir alanı yoksa (eski yanıt biçimi) gönderim gerçek kabul edilir
    const sayilir = ok && govde?.sayilir !== false;
    // Elenen ve hata alan denemeler de gorunsun: form gelmiyorsa sebebin
    // ziyaretci mi, filtre mi, sunucu mu oldugu GA4'ten okunabilsin.
    ga4Olay("form_denemesi", { form: veri.kaynak, durum: sayilir ? "sayildi" : ok ? "suphe" : "hata" });
    return { ok, sayilir };
  } catch {
    ga4Olay("form_denemesi", { form: veri.kaynak, durum: "ag-hatasi" });
    return { ok: false, sayilir: false };
  }
}

// Mobil tarayıcılar window.open'ı engelleyebiliyor; engellenirse aynı sekmede açarız
export function whatsappAc(url: string) {
  const pencere = window.open(url, "_blank");
  if (!pencere) {
    window.location.href = url;
  }
}
