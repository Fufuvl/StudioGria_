// Meta Pixel yardımcıları
// Piksel: "Gria Web Site" (Meta Events Manager)
// ID'yi Vercel'de NEXT_PUBLIC_META_PIXEL_ID ile de verebilirsiniz; verilmezse aşağıdaki değer kullanılır.
export const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID || "1657840648966297";

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    gtag?: (...args: any[]) => void;
  }
}

// Olcum kodlari (gtag, fbq) layout.tsx'te lazyOnload ile, sayfa gorundukten
// sonra yuklenir. O ana kadar tetiklenen olay (ornegin ilk acilistaki
// ViewContent ya da erken bir WhatsApp tiklamasi) kaybolmasin diye kod hazir
// olana kadar kisa araliklarla beklenir; 20 sn icinde gelmezse (reklam
// engelleyici) sessizce vazgecilir.
function hazirOlunca(hazir: () => boolean, calistir: () => void) {
  if (typeof window === "undefined") return;
  if (hazir()) {
    calistir();
    return;
  }
  let deneme = 0;
  const zamanlayici = window.setInterval(() => {
    deneme += 1;
    if (hazir()) {
      window.clearInterval(zamanlayici);
      calistir();
    } else if (deneme >= 66) {
      window.clearInterval(zamanlayici);
    }
  }, 300);
}

// GA4 olayi. Organik aramadan gelen musteriyi olcmenin tek yolu budur: form
// dolduran ziyaretcinin kanali (Google organik, Meta, dogrudan) GA4'te bu
// olay uzerinden gorulur. GA4'te "generate_lead" onemli etkinlik olarak
// isaretlenmelidir.
export function ga4Olay(olay: string, params?: Record<string, unknown>) {
  hazirOlunca(
    () => typeof window.gtag === "function",
    () => window.gtag?.("event", olay, params),
  );
}

type PixelEventParams = Record<string, unknown>;

// fbq henüz yüklenmediyse yüklenene kadar bekler; sunucu tarafında sessizce geçer
export function trackPixelEvent(event: string, params?: PixelEventParams) {
  hazirOlunca(
    () => typeof window.fbq === "function",
    () => window.fbq?.("track", event, params),
  );
}

// Form dolduran ziyaretçi: reklam optimizasyonunun hedef olayı
export function trackLead(params?: PixelEventParams) {
  trackPixelEvent("Lead", params);
  ga4Olay("generate_lead", {
    form_adi: params?.content_name,
    sektor: params?.content_category,
  });
}

// İletişime geçme niyeti (WhatsApp, telefon, e-posta)
export function trackContact(params?: PixelEventParams) {
  trackPixelEvent("Contact", params);
  ga4Olay("iletisim_tiklama", params);
}

// Hizmet, portfolyo ve iletişim gibi niyet taşıyan sayfaların görüntülenmesi
export function trackViewContent(params?: PixelEventParams) {
  trackPixelEvent("ViewContent", params);
}

// Site içi arama (SSS sayfasındaki soru arama kutusu)
export function trackSearch(searchString: string) {
  trackPixelEvent("Search", { search_string: searchString });
}

// ViewContent gönderilecek sayfalar. Buraya girmeyen sayfalar yalnızca PageView üretir,
// böylece ilgi sinyali gerçekten niyet taşıyan sayfalarda toplanır.
const VIEW_CONTENT_PAGES: {
  match: (pathname: string) => boolean;
  content_name: string;
  content_category: string;
}[] = [
  {
    match: (p) => p === "/hizmetler" || p.startsWith("/hizmetler/"),
    content_name: "Hizmetler",
    content_category: "Hizmet",
  },
  {
    match: (p) => p === "/referanslar",
    content_name: "Referanslar",
    content_category: "Referans",
  },
  {
    match: (p) => p === "/ai-destekli-cozumler",
    content_name: "AI Destekli Çözümler",
    content_category: "Hizmet",
  },
  {
    match: (p) => p.startsWith("/portfolio"),
    content_name: "Portfolyo",
    content_category: "Portfolyo",
  },
  {
    match: (p) => p === "/contact",
    content_name: "İletişim Sayfası",
    content_category: "İletişim",
  },
  {
    match: (p) => p === "/teklif",
    content_name: "Teklif Sayfası",
    content_category: "Kampanya",
  },
  {
    match: (p) => p === "/ai-urun-gorseli",
    content_name: "AI Ürün Görseli Sayfası",
    content_category: "Kampanya",
  },
];

export function getViewContentParams(pathname: string): PixelEventParams | null {
  const page = VIEW_CONTENT_PAGES.find((item) => item.match(pathname));
  if (!page) return null;
  return {
    content_name: page.content_name,
    content_category: page.content_category,
  };
}
