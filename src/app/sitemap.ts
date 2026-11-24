import { MetadataRoute } from "next";
import { hizmetler } from "@/data/hizmet-data";
import { blogYazilari } from "@/data/blog-yazilari";
import { bolgeler } from "@/data/bolge-data";
import { sektorler } from "@/data/sektor-data";
import { yayindakiVakalar } from "@/data/vaka-data";
import { SITE_URL } from "@/data/kurulus-data";

export default function sitemap(): MetadataRoute.Sitemap {
  // Alan adi tek kaynaktan gelir: src/data/kurulus-data.ts
  const baseUrl = SITE_URL;
  // Sabit sayfa, hizmet ve bolge iceriginin son gercek degisim tarihi. Her
  // derlemede "bugun" yazmak Google'in lastmod sinyalini tamamen yok
  // saymasina yol acar; icerik degistiginde bu tarih elle guncellenir.
  const lastModified = new Date("2026-10-17");
  // 18 Eki 2026: dort yeni sektor sayfasi, klinik acilis gorseli
  const sektorGuncelleme = new Date("2026-10-18");
  // 18 Kas 2026: ana sayfa ve ilce sayfalari Bati Istanbul kimligine cekildi.
  // 24 Kas 2026: ana sayfa, ilce ve hizmet sayfalarina gomulu teklif formu.
  const yerelGuncelleme = new Date("2026-11-24");

  // Blog listesinin tazeligi en yeni yazinin tarihinden gelir; her derlemede
  // "bugun" yazmak arama motorlarina yanlis tazelik sinyali verir.
  const enYeniYazi = blogYazilari
    .map((yazi) => new Date(yazi.guncelleme ?? yazi.tarih).getTime())
    .sort((a, b) => b - a)[0];
  const blogSonGuncelleme = enYeniYazi ? new Date(enYeniYazi) : lastModified;

  const sabitSayfalar: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: yerelGuncelleme,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/hizmetler`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/teklif`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ai-destekli-cozumler`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ai-urun-gorseli`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: blogSonGuncelleme,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/bolgeler`,
      lastModified: yerelGuncelleme,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/sektorler`,
      lastModified: sektorGuncelleme,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/referanslar`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about-us`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/gizlilik`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  // Hizmet detay sayfalari katalogdan otomatik uretilir
  const hizmetSayfalari: MetadataRoute.Sitemap = hizmetler.map((hizmet) => ({
    url: `${baseUrl}/hizmetler/${hizmet.slug}`,
    lastModified: yerelGuncelleme,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  // Blog yazilari: yazi guncellendiyse guncelleme tarihi, yoksa yayin tarihi
  const blogSayfalari: MetadataRoute.Sitemap = blogYazilari.map((yazi) => ({
    url: `${baseUrl}/blog/${yazi.slug}`,
    lastModified: new Date(yazi.guncelleme ?? yazi.tarih),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  // Bolge sayfalari: yerel arama sonuclari icin
  const bolgeSayfalari: MetadataRoute.Sitemap = bolgeler.map((bolge) => ({
    url: `${baseUrl}/bolgeler/${bolge.slug}`,
    lastModified: yerelGuncelleme,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  // Sektor sayfalari: sektor + hizmet aramalari icin
  const sektorSayfalari: MetadataRoute.Sitemap = sektorler.map((sektor) => ({
    url: `${baseUrl}/sektorler/${sektor.slug}`,
    lastModified: sektorGuncelleme,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  // Vaka calismalari: yalnizca musteri izniyle yayina alinanlar
  const vakaSayfalari: MetadataRoute.Sitemap = yayindakiVakalar().map((vaka) => ({
    url: `${baseUrl}/referanslar/${vaka.slug}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    ...sabitSayfalar,
    ...hizmetSayfalari,
    ...sektorSayfalari,
    ...blogSayfalari,
    ...bolgeSayfalari,
    ...vakaSayfalari,
  ];
}
