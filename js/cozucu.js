// cozucu.js — Bir bölümdeki BÜTÜN atışları dener: hangileri hedefe ulaşıyor, ne kadar yer bırakıyorlar?
//
// Nişan tam sayılı bir ok olduğu için olası atışlar bir kareli kâğıdın noktaları gibidir:
// yarıçapı 100 olan dairenin içinde yaklaşık 31 bin nokta. Bilgisayar için bu az; hepsini uçururuz.
//
// "Çözüm var" demek yetmez. Yalnızca tek bir nokta tutuyorsa oyuncunun onu bulması şans işidir.
// Bu yüzden PAY'ı ölçüyoruz: isabet eden bir noktanın çevresinde, her yöne kaç birim kaysan da
// hâlâ isabet eden en büyük kare. Pay 3 ise nişan her yöne 3 birim kayabilir.

import { EN_COK_ADIM, GUC_ALTI, GUC_USTU, Ucus, hepsiAlindi, uzunluk } from "./mantik.js";

const EN = 2 * GUC_USTU + 1; // tablonun eni: -100 ... +100
const sira = (x, y) => (y + GUC_USTU) * EN + (x + GUC_USTU);

export function tara(bolum) {
  const isabet = new Uint8Array(EN * EN); // 0 ya da 1: kareli kâğıt (Python: bytearray)
  const tamIsabet = new Uint8Array(EN * EN); // bütün mektupları da toplayan atışlar
  const sonuclar = { hedef: 0, carpti: 0, kayboldu: 0, sure: 0 };
  let toplam = 0;

  for (let y = -GUC_USTU; y <= GUC_USTU; y++) {
    for (let x = -GUC_USTU; x <= GUC_USTU; x++) {
      const boy = uzunluk(x, y);
      if (boy < GUC_ALTI || boy > GUC_USTU) continue;
      const ucus = new Ucus(bolum, { x, y });
      while (ucus.durum === "ucuyor" && ucus.adimSayisi < EN_COK_ADIM) ucus.adim();
      toplam++;
      sonuclar[ucus.durum]++;
      if (ucus.durum === "hedef") {
        isabet[sira(x, y)] = 1;
        if (hepsiAlindi(ucus)) tamIsabet[sira(x, y)] = 1;
      }
    }
  }

  // mektuplu: aynı ölçüm, ama yalnızca bütün mektupları toplayan atışlar için
  return { toplam, sonuclar, oran: sonuclar.hedef / toplam, ...enGenisYer(isabet), mektuplu: enGenisYer(tamIsabet) };
}

// Kareyi halka halka büyütmek yerine: her turda, 8 komşusundan biri bile boş olan noktaları sil
// (kenardan bir kat soymak gibi). Son kalan nokta en geniş yerin ortasıdır, tur sayısı da payıdır.
// Python'da olsa "en büyük kare" için yazılan dinamik programlama sorusunun akrabası.
export function enGenisYer(isabet) {
  let kalan = isabet;
  let pay = -1; // hiç isabet yoksa -1 kalır
  let nisan = null;
  while (true) {
    const ilk = kalan.indexOf(1);
    if (ilk === -1) return { pay, nisan };
    pay++;
    nisan = { x: (ilk % EN) - GUC_USTU, y: Math.floor(ilk / EN) - GUC_USTU };

    const soyulmus = new Uint8Array(EN * EN);
    for (let y = 1; y < EN - 1; y++) {
      for (let x = 1; x < EN - 1; x++) {
        const i = y * EN + x;
        soyulmus[i] = kalan[i]
          & kalan[i - 1] & kalan[i + 1]
          & kalan[i - EN - 1] & kalan[i - EN] & kalan[i - EN + 1]
          & kalan[i + EN - 1] & kalan[i + EN] & kalan[i + EN + 1];
      }
    }
    kalan = soyulmus;
  }
}
