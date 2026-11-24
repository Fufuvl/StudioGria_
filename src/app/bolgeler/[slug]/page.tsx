import { bulunmaEki, ayrilmaEki } from "@/utils/turkce-ek";
import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Wrapper from "@/layouts/wrapper";
import HeaderEleven from "@/layouts/headers/header-eleven";
import FooterTwo from "@/layouts/footers/footer-two";
import SosyalKanit from "@/components/sosyal-kanit";
import TeklifBolumu from "@/components/teklif-bolumu";
import {
  bolgeler,
  bolgeBul,
  batiIstanbulMu,
  batiIstanbulBolgeleri,
} from "@/data/bolge-data";
import MusteriSozleri from "@/components/musteri-sozleri";
import { musteriVideoSemalari } from "@/data/musteri-sozleri-data";
import StudyoHarita, { yolTarifiAdresi } from "@/components/studyo-harita";
import { hizmetBul } from "@/data/hizmet-data";
import {
  KIMLIK,
  SITE_URL,
  grafSemasi,
  kirintiSemasi,
  kunye,
  sssSemasi,
} from "@/data/kurulus-data";
import styles from "../bolgeler.module.scss";

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return bolgeler.map((bolge) => ({ slug: bolge.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const bolge = bolgeBul(params.slug);
  if (!bolge) return {};
  const url = `/bolgeler/${bolge.slug}`;
  return {
    title: bolge.seoBaslik,
    description: bolge.seoAciklama,
    alternates: { canonical: url },
    openGraph: {
      title: bolge.seoBaslik,
      description: bolge.seoAciklama,
      url,
    },
    twitter: { card: "summary_large_image", title: bolge.seoBaslik, description: bolge.seoAciklama },
  };
}

export default function BolgePage({ params }: Props) {
  const bolge = bolgeBul(params.slug);
  if (!bolge) notFound();

  // Komsu ilceler once: Bati Istanbul listesi (bu sayfa haric), sonra
  // Istanbul'un geri kalani. Yerel ic baglanti agirligi stüdyoya yakin
  // ilcelerde toplanir (18 Kas 2026).
  const bati = batiIstanbulMu(bolge.slug);
  const komsuBolgeler = batiIstanbulBolgeleri.filter((b) => b.slug !== bolge.slug);
  const digerBolgeler = bolgeler.filter(
    (b) => b.slug !== bolge.slug && !batiIstanbulMu(b.slug),
  );
  const videoKimlikleri = bolge.videoKimlikleri ?? [];
  const merkezIlce = bolge.slug === "buyukcekmece-sosyal-medya-ajansi";

  const bolgeAdresi = `${SITE_URL}/bolgeler/${bolge.slug}`;

  // Yerel isletme semasi: Google'in hizmet verilen bolgeyi anlamasini saglar.
  // Ad, adres ve telefon kurulus kunyesinden gelir; sayfada elle yazilmaz.
  // Yerel siralamada bu uc bilginin her yerde birebir ayni olmasi sarttir.
  const sayfaSemasi = grafSemasi([
    {
      "@type": "ProfessionalService",
      "@id": `${bolgeAdresi}#yerel`,
      name: `Studio Gria ${bolge.ilce}`,
      description: bolge.seoAciklama,
      url: bolgeAdresi,
      email: kunye.eposta,
      telephone: kunye.telefon,
      priceRange: kunye.fiyatBandi,
      image: kunye.logo,
      address: {
        "@type": "PostalAddress",
        streetAddress: kunye.adres.sokak,
        addressLocality: kunye.adres.ilce,
        addressRegion: kunye.adres.il,
        postalCode: kunye.adres.postaKodu,
        addressCountry: kunye.adres.ulke,
      },
      areaServed: {
        "@type": "AdministrativeArea",
        name: bolge.ilce,
        containedInPlace: { "@type": "City", name: "İstanbul" },
      },
      parentOrganization: { "@id": KIMLIK.kurulus },
      // Bu bolgede one cikardigimiz hizmetler
      makesOffer: bolge.odak
        .map((odak) => hizmetBul(odak.hizmetSlug))
        .filter((hizmet): hizmet is NonNullable<typeof hizmet> => Boolean(hizmet))
        .map((hizmet) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            "@id": `${SITE_URL}/hizmetler/${hizmet.slug}#hizmet`,
            name: hizmet.ad,
          },
        })),
    },
    {
      "@type": "WebPage",
      "@id": `${bolgeAdresi}#sayfa`,
      url: bolgeAdresi,
      name: bolge.seoBaslik,
      description: bolge.seoAciklama,
      inLanguage: "tr-TR",
      isPartOf: { "@id": KIMLIK.website },
      about: { "@id": `${bolgeAdresi}#yerel` },
    },
    kirintiSemasi([
      { ad: "Ana sayfa", yol: "/" },
      { ad: "Hizmet bölgelerimiz", yol: "/bolgeler" },
      { ad: bolge.ilce, yol: `/bolgeler/${bolge.slug}` },
    ]),
    ...(videoKimlikleri.length ? musteriVideoSemalari(videoKimlikleri) : []),
    // Ilceye ozgu sorular; Google semadaki cevabin sayfada gorunmesini sart kosar
    ...(bolge.sorular?.length ? [sssSemasi(bolge.sorular, `/bolgeler/${bolge.slug}`)] : []),
  ]);

  return (
    <Wrapper>
      <HeaderEleven transparent={false} />

      <main className={styles.sayfa}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: sayfaSemasi }}
        />

        <section className={styles.hero}>
          <div className={styles.kapsayici}>
            <span className={`${styles.rozet} sg-gir sg-gir-1`}>
              {bolge.ilce}, İstanbul
            </span>
            <h1 className={`${styles.heroBaslik} sg-gir sg-gir-2`}>{bolge.h1}</h1>
            <p className={`${styles.heroSpot} sg-gir sg-gir-3`}>{bolge.giris}</p>
            <p className={`${styles.mesafe} sg-gir sg-gir-4`}>{bolge.mesafeNotu}</p>
            <p className="sg-gir sg-gir-4">
              <a className="sg-split-cta" href="#teklif-formu">
                Teklif alın
              </a>
            </p>
            <div className="sg-gir sg-gir-5">
              <SosyalKanit />
            </div>
          </div>
        </section>

        <section className={styles.bolum}>
          <div className={styles.kapsayici}>
            <h2 className={styles.bolumBaslik}>
              {bulunmaEki(bolge.ilce)} işletme dokusu ve içeriğin işlevi
            </h2>
            <div className={styles.dokuMetin}>
              {bolge.doku.map((paragraf) => (
                <p key={paragraf.slice(0, 40)}>{paragraf}</p>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.bolum}>
          <div className={styles.kapsayici}>
            <h2 className={styles.bolumBaslik}>
              {bolge.ilce} için öne çıkardığımız çalışmalar
            </h2>
            <div className={styles.odakIzgara}>
              {bolge.odak.map((odak) => {
                const hizmet = hizmetBul(odak.hizmetSlug);
                return (
                  <div className={styles.odakKart} key={odak.baslik}>
                    <h3 className={styles.odakBaslik}>{odak.baslik}</h3>
                    <p className={styles.odakMetin}>{odak.metin}</p>
                    {hizmet && (
                      <Link
                        className={styles.odakBag}
                        href={`/hizmetler/${hizmet.slug}`}
                      >
                        {hizmet.ad}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {bolge.reklam && (
          <section className={styles.bolum}>
            <div className={styles.kapsayici}>
              <h2 className={styles.bolumBaslik}>{bolge.reklam.baslik}</h2>
              <div className={styles.dokuMetin}>
                {bolge.reklam.paragraflar.map((paragraf) => (
                  <p key={paragraf.slice(0, 40)}>{paragraf}</p>
                ))}
              </div>
              <div className={styles.reklamBaglar}>
                {bolge.reklam.baglar.map((bag) => (
                  <Link className={styles.odakBag} href={bag.yol} key={bag.yol}>
                    {bag.ad}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {bolge.yerelMusteriler && bolge.yerelMusteriler.length > 0 && (
          <section className={styles.bolum}>
            <div className={styles.kapsayici}>
              <h2 className={styles.bolumBaslik}>
                {bulunmaEki(bolge.ilce)} birlikte çalıştığımız markalar
              </h2>
              <div className={styles.odakIzgara}>
                {bolge.yerelMusteriler.map((m) => (
                  <div className={styles.odakKart} key={m.ad}>
                    <h3 className={styles.odakBaslik}>{m.ad}</h3>
                    <p className={styles.odakMetin}>{m.is}</p>
                    {m.yol && (
                      <Link className={styles.odakBag} href={m.yol}>
                        Çalışmayı inceleyin
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {videoKimlikleri.length > 0 && (
          <MusteriSozleri
            kimlikler={videoKimlikleri}
            kimlik={`${bolge.slug}-yorum`}
            rozet={`${bolge.ilce} müşterimiz anlatıyor`}
            baslik={
              <>
                {ayrilmaEki(bolge.ilce)} <em>bir müşterimiz</em> anlatıyor
              </>
            }
          />
        )}

        {bati && (
          <section className={styles.bolum}>
            <div className={styles.kapsayici}>
              <h2 className={styles.bolumBaslik}>
                {merkezIlce
                  ? "Stüdyomuz Büyükçekmece Mimaroba'da"
                  : `${bolge.ilce} ve Büyükçekmece'deki stüdyomuz`}
              </h2>
              <div className={styles.dokuMetin}>
                <p>
                  {kunye.ad}, {kunye.adres.sokak}, {kunye.adres.postaKodu}{" "}
                  {kunye.adres.ilce}/{kunye.adres.il}. Telefon{" "}
                  <a href={`tel:${kunye.telefon}`}>+90 538 865 44 05</a>.
                </p>
                <p>
                  {merkezIlce
                    ? "Mimaroba, Sinanoba, Kumburgaz, Celaliye, Tepecik ve Alkent 2000'deki işletmelere aynı gün çekime gelebiliyoruz; toplantıyı isterseniz stüdyomuzda, isterseniz işletmenizde yapıyoruz."
                    : `${bolge.mesafeNotu} Toplantıyı isterseniz stüdyomuzda, isterseniz işletmenizde yapıyoruz.`}
                </p>
              </div>
              {merkezIlce && <StudyoHarita />}
              <div className={styles.reklamBaglar}>
                <a
                  className={styles.odakBag}
                  href={yolTarifiAdresi(`${bolge.ilce}, İstanbul`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {merkezIlce ? "Yol tarifi alın" : `${ayrilmaEki(bolge.ilce)} yol tarifi`}
                </a>
                <Link className={styles.odakBag} href="/contact">
                  İletişim
                </Link>
              </div>
            </div>
          </section>
        )}

        {bolge.sorular && bolge.sorular.length > 0 && (
          <section className={styles.bolum}>
            <div className={styles.kapsayici}>
              <h2 className={styles.bolumBaslik}>
                {bulunmaEki(bolge.ilce)} işletmelerin sorduğu sorular
              </h2>
              <div className={styles.sorular}>
                {bolge.sorular.map((kayit, sira) => (
                  <details className={styles.soru} key={kayit.soru} open={sira === 0}>
                    <summary className={styles.soruBaslik}>{kayit.soru}</summary>
                    <p className={styles.soruCevap}>{kayit.cevap}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        <TeklifBolumu
          kaynak={`İlçe sayfası: ${bolge.ilce}`}
          baslik={
            <>
              {bulunmaEki(bolge.ilce, "ki")} işletmeniz için <em>teklif alın</em>
            </>
          }
          spot="İşinizi dinleyip size uygun çalışma modelini ve fiyatı içeren bir teklif sunumu hazırlıyoruz. Görüşme için bir taahhüt gerekmiyor."
        />

        <section className={styles.bolum}>
          <div className={styles.kapsayici}>
            <div className={styles.digerler}>
              <h2 className={styles.digerBaslik}>
                {bati ? "Batı İstanbul'da komşu ilçeler" : "Stüdyomuza yakın Batı İstanbul ilçeleri"}
              </h2>
              <ul className={styles.digerListe}>
                {komsuBolgeler.map((b) => (
                  <li key={b.slug}>
                    <Link className={styles.digerBag} href={`/bolgeler/${b.slug}`}>
                      {b.ilce} sosyal medya ajansı
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.digerler}>
              <h2 className={styles.digerBaslik}>İstanbul&apos;un diğer ilçeleri</h2>
              <ul className={styles.digerListe}>
                {digerBolgeler.map((b) => (
                  <li key={b.slug}>
                    <Link className={styles.digerBag} href={`/bolgeler/${b.slug}`}>
                      {b.ilce}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <FooterTwo topCls="" />
    </Wrapper>
  );
}
