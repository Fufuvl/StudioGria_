import React from "react";
import TeklifForm, { TeklifFormAyar } from "@/app/teklif/teklif-form";
import styles from "./teklif-bolumu.module.scss";

// Sayfa icine gomulu teklif formu. 24 Kas 2026: aramadan gelen ziyaretcinin
// indigi sayfalarin cogunda (ilce, hizmet, blog, ana sayfa) form yoktu;
// ziyaretci /teklif'e ikinci bir tiklamayla gitmek zorundaydi. Bu bolum formu
// ziyaretcinin oldugu sayfaya getirir. Kisa form: ad, telefon, sektor.
type Props = {
  // Bildirim e-postasindaki "Kaynak" satiri; hangi sayfadan geldigini soyler
  kaynak: string;
  baslik: React.ReactNode;
  spot?: string;
  // Dar sutun (blog yazisi) icin tek sutunlu yerlesim
  dar?: boolean;
  form?: Partial<TeklifFormAyar>;
};

const MADDELER = [
  "Aynı gün içinde dönüş yapıyoruz",
  "Teklif sunumu ücretsiz, görüşme için taahhüt gerekmez",
  "Çalışma modeli ve fiyat sunumda açıkça yazar",
];

export default function TeklifBolumu({
  kaynak,
  baslik,
  spot = "Formu doldurun, işinizi dinleyip size uygun çalışma modelini ve fiyatı içeren teklif sunumunu hazırlayalım.",
  dar = false,
  form,
}: Props) {
  return (
    <section
      id="teklif-formu"
      className={`${styles.bolum} ${dar ? styles.dar : ""}`}
      aria-labelledby="teklif-bolumu-baslik"
    >
      <div className={styles.kapsayici}>
        <div className={styles.izgara}>
          <div>
            <span className={styles.rozet}>Teklif</span>
            <h2 id="teklif-bolumu-baslik" className={styles.baslik}>
              {baslik}
            </h2>
            <p className={styles.spot}>{spot}</p>
            {!dar && (
              <ul className={styles.liste}>
                {MADDELER.map((madde) => (
                  <li key={madde}>{madde}</li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <TeklifForm
              kaynak={kaynak}
              baslik="Teklif formu"
              spot="Üç bilgi yeterli. Aynı gün içinde dönüş yapıyoruz."
              modelSecimi={false}
              yapiskan={false}
              kisa
              {...form}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
