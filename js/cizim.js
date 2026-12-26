// cizim.js — Oyunu eski bir gök atlası gibi çizer: krem kâğıt, mürekkep çizgiler, taramalı gezegenler.
//
// Buradaki hiçbir şey fiziği etkilemez; yalnızca mantik.js'in sayılarını resme çevirir.

import { ADIM, HARITA, MEKTUP_R, ONIZLEME_ADIMI, gezegenlerSonra, uzunluk, yolHesapla } from "./mantik.js";

const KAGIT = "#f0e6cf";
const MUREKKEP = "#2a2833";
const SOLUK = "rgba(42, 40, 51, 0.16)";
const KALEM = "#b5342a"; // kırmızı kalem yalnızca sondaya ve izine ait
const BOYALAR = ["#dcb878", "#a9bfc4", "#b9ba8c", "#d3a792"]; // gezegenlerin suluboyası

// Çekim halkaları: ivmenin bu değerlere düştüğü uzaklıklar. Haritadaki eş yükselti eğrileri gibi,
// halkaları geniş olan gezegen daha ağırdır.
const HALKALAR = [400, 200, 100];

const TAM_TUR = Math.PI * 2;

export class Cizer {
  constructor(tuval) {
    this.tuval = tuval;
    this.c = tuval.getContext("2d");
    this.zemin = document.createElement("canvas"); // hiç değişmeyen resim: kâğıt, duran gezegenler, hedef
    this.en = 0;
    this.boy = 0;
  }

  bolumKur(bolum) {
    this.bolum = bolum;
    this.boyalar = new Map(bolum.gezegenler.map((g, i) => [g.ad, BOYALAR[i % BOYALAR.length]]));
    this.boyutlandir();
  }

  // Tuvali bulunduğu kutuya, haritayı da tuvale sığdırır.
  boyutlandir() {
    const kutu = this.tuval.parentElement;
    this.en = kutu.clientWidth;
    this.boy = kutu.clientHeight;
    this.yogunluk = Math.min(window.devicePixelRatio || 1, 3); // keskin ekranlarda bulanık olmasın
    this.olcek = Math.min(this.en, this.boy) / HARITA;
    this.solX = (this.en - HARITA * this.olcek) / 2;
    this.ustY = (this.boy - HARITA * this.olcek) / 2;
    for (const t of [this.tuval, this.zemin]) {
      t.width = Math.round(this.en * this.yogunluk);
      t.height = Math.round(this.boy * this.yogunluk);
    }
    if (this.en > 0 && this.boy > 0) this.#zeminiCiz();
  }

  // Harita biriminden ekran pikseline.
  ekrana(x, y) {
    return { x: this.solX + x * this.olcek, y: this.ustY + y * this.olcek };
  }

  // nisan: gösterilecek nişan oku ya da null.
  ciz(oyun, nisan) {
    if (this.en === 0 || this.boy === 0) return;
    const { c } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.zemin, 0, 0);
    c.setTransform(this.yogunluk, 0, 0, this.yogunluk, 0, 0);

    this.#mektuplar(oyun);
    this.#hareketliler(oyun);

    // Eski izler: en yenisi en koyu.
    oyun.izler.forEach(({ noktalar, durum }, i) => {
      const yas = oyun.izler.length - 1 - i; // 0 = en yeni
      const saydamlik = [0.75, 0.3, 0.15][yas];
      this.#iz(noktalar, saydamlik, yas === 0 ? 2 : 1.5);
      if (durum !== "hedef") this.#carpi(noktalar.at(-1), saydamlik);
    });

    if (nisan) this.#nisan(nisan);
    if (oyun.ucus) {
      this.#iz(oyun.iz, 1, 2.5);
      this.#sonda(oyun.ucus.s, uzunluk(oyun.ucus.s.vx, oyun.ucus.s.vy));
    } else if (oyun.kazandi) {
      this.#varis();
    }
  }

  // ---------- Hareketli parçalar ----------

  // Uçarken gezegenlerin o anki yeri, varınca varış anındaki yeri, nişan alırken başlangıç yeri.
  #hareketliler(oyun) {
    if (!this.bolum.gezegenler.some((g) => g.tur)) return;
    const { ucus, kazandi, sonUcus } = oyun;
    const gezegenler = ucus ? ucus.gezegenler : gezegenlerSonra(this.bolum, kazandi ? sonUcus.adimSayisi : 0);
    // Iskalayan atışın bittiği anda gezegenler neredeydi? Boş çemberle göster, yoksa çarpı işareti
    // boşlukta duruyormuş gibi görünür.
    if (!ucus && !kazandi && sonUcus) {
      for (const g of gezegenlerSonra(this.bolum, sonUcus.adimSayisi)) if (g.tur) this.#hayalet(g);
    }
    for (const g of gezegenler) {
      if (!g.tur) continue;
      this.#halkalar(this.c, g);
      this.#gezegen(this.c, g, this.boyalar.get(g.ad));
      this.#etiket(this.c, g, false);
    }
  }

  // Uçarken ve varınca alınan mektupların yalnızca soluk izi kalır; nişan alırken hepsi yerindedir.
  #mektuplar(oyun) {
    const alinan = oyun.ucus?.alinan ?? (oyun.kazandi ? oyun.sonUcus.alinan : new Set());
    const { c } = this;
    (this.bolum.mektuplar ?? []).forEach((m, i) => {
      const { x, y } = this.ekrana(m.x, m.y);
      const alan = MEKTUP_R * this.olcek;
      const en = Math.max(alan * 0.72, 7); // zarfın yarı eni; küçük ekranda da seçilsin
      const boy = en * 0.68;
      c.save();
      c.strokeStyle = MUREKKEP;
      if (alinan.has(i)) c.globalAlpha = 0.25;
      else {
        c.fillStyle = "#fffaf0";
        c.fillRect(x - en, y - boy, 2 * en, 2 * boy);
      }
      c.lineWidth = 1.5;
      c.lineJoin = "round";
      c.beginPath();
      c.rect(x - en, y - boy, 2 * en, 2 * boy);
      c.moveTo(x - en, y - boy); // zarfın kapağı
      c.lineTo(x, y + boy * 0.15);
      c.lineTo(x + en, y - boy);
      c.stroke();
      c.restore();
    });
  }

  #hayalet(g) {
    const { c } = this;
    const { x, y } = this.ekrana(g.x, g.y);
    c.save();
    c.strokeStyle = KALEM;
    c.globalAlpha = 0.6;
    c.lineWidth = 1.2;
    c.setLineDash([3, 4]);
    c.beginPath();
    c.arc(x, y, g.r * this.olcek, 0, TAM_TUR);
    c.stroke();
    c.restore();
  }

  #iz(noktalar, saydamlik, kalinlik) {
    const { c } = this;
    c.save();
    c.globalAlpha = saydamlik;
    c.strokeStyle = KALEM;
    c.lineWidth = kalinlik;
    c.lineJoin = "round";
    c.beginPath();
    // Her 3 noktadan biri göze yeter; son nokta her zaman çizilir.
    noktalar.forEach((n, i) => {
      if (i % 3 !== 0 && i !== noktalar.length - 1) return;
      const { x, y } = this.ekrana(n.x, n.y);
      c.lineTo(x, y); // ilk lineTo, moveTo gibi davranır
    });
    c.stroke();
    c.restore();
  }

  #carpi(nokta, saydamlik) {
    const { c } = this;
    const { x, y } = this.ekrana(nokta.x, nokta.y);
    c.save();
    c.globalAlpha = saydamlik;
    c.strokeStyle = KALEM;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(x - 5, y - 5);
    c.lineTo(x + 5, y + 5);
    c.moveTo(x + 5, y - 5);
    c.lineTo(x - 5, y + 5);
    c.stroke();
    c.restore();
  }

  // Noktalı nişan çizgisi: gerçek uçuşun ilk adımları. Fizik burada yeniden YAZILMAZ, yolHesapla kullanılır.
  #nisan(nisan) {
    const { c } = this;
    const { noktalar } = yolHesapla(this.bolum, nisan, ONIZLEME_ADIMI);
    c.fillStyle = MUREKKEP;
    for (let i = 8; i < noktalar.length; i += 8) {
      const { x, y } = this.ekrana(noktalar[i].x, noktalar[i].y);
      const kalan = 1 - i / ONIZLEME_ADIMI; // uca doğru küçülür
      c.beginPath();
      c.arc(x, y, 1.2 + 1.8 * kalan, 0, TAM_TUR);
      c.fill();
    }
    const ilk = noktalar[0];
    this.#sonda({ ...ilk, vx: nisan.x, vy: nisan.y }, uzunluk(nisan.x, nisan.y));
  }

  #sonda(s, hiz) {
    const { c } = this;
    const yer = this.ekrana(s.x, s.y);
    const yx = hiz > 0 ? s.vx / hiz : 1; // boyu 1 olan yön oku
    const yy = hiz > 0 ? s.vy / hiz : 0;

    // Ekranın dışına çıktıysa kenarda, bulunduğu yanda göster.
    const x = Math.min(Math.max(yer.x, 12), this.en - 12);
    const y = Math.min(Math.max(yer.y, 12), this.boy - 12);
    const disarida = x !== yer.x || y !== yer.y;

    c.save();
    // Eksenleri sondanın yönüne çevir: artık "ileri" hep +x. (sin/cos'a gerek kalmadan)
    c.transform(yx, yy, -yy, yx, x, y);
    c.globalAlpha = disarida ? 0.45 : 1;
    c.fillStyle = KALEM;
    c.strokeStyle = KAGIT;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(10, 0);
    c.lineTo(-6, 6);
    c.lineTo(-3, 0);
    c.lineTo(-6, -6);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
  }

  #varis() {
    const { c } = this;
    const { hedef } = this.bolum;
    const { x, y } = this.ekrana(hedef.x, hedef.y);
    c.fillStyle = KALEM;
    this.#pusulaGulu(c, x, y, hedef.r * this.olcek * 0.8);
    c.fill();
  }

  // ---------- Kâğıt ----------

  #zeminiCiz() {
    const c = this.zemin.getContext("2d");
    c.setTransform(this.yogunluk, 0, 0, this.yogunluk, 0, 0);
    c.fillStyle = KAGIT;
    c.fillRect(0, 0, this.en, this.boy);
    this.#cizelge(c);
    this.#yildizlar(c);
    const { ev, hedef, gezegenler } = this.bolum;
    const duranlar = gezegenler.filter((g) => !g.tur); // hareketliler her karede ayrıca çizilir
    for (const g of [ev, ...duranlar]) this.#halkalar(c, g);
    this.#turlar(c);
    this.#hedef(c, hedef);
    this.#gezegen(c, ev, KAGIT);
    for (const g of duranlar) this.#gezegen(c, g, this.boyalar.get(g.ad));
    this.#etiket(c, hedef, true);
    for (const g of [ev, ...duranlar]) this.#etiket(c, g, false);
  }

  // Hareketli gezegenlerin yolu. Oklar bir saniye arayla durur ve gidiş yönünü gösterir:
  // araları açıksa gezegen hızlıdır, üçüncü ok kalkıştan üç saniye sonraki yeridir.
  #turlar(c) {
    c.save();
    c.strokeStyle = MUREKKEP;
    c.fillStyle = MUREKKEP;
    c.lineWidth = 1;
    const birSaniye = Math.round(1 / ADIM);
    for (const g of this.bolum.gezegenler) {
      if (!g.tur) continue;
      const m = this.ekrana(g.tur.x, g.tur.y);
      c.globalAlpha = 0.55;
      c.setLineDash([7, 5]);
      c.beginPath();
      c.arc(m.x, m.y, uzunluk(g.x - g.tur.x, g.y - g.tur.y) * this.olcek, 0, TAM_TUR);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
      for (let saniye = 1; saniye < g.tur.sure; saniye++) {
        const yer = gezegenlerSonra(this.bolum, saniye * birSaniye).find((h) => h.ad === g.ad);
        const boy = uzunluk(yer.x - yer.eskiX, yer.y - yer.eskiY);
        const yx = (yer.x - yer.eskiX) / boy; // son adımdaki gidiş yönü
        const yy = (yer.y - yer.eskiY) / boy;
        const { x, y } = this.ekrana(yer.x, yer.y);
        c.beginPath();
        c.moveTo(x + yx * 6, y + yy * 6);
        c.lineTo(x - yx * 4 - yy * 4, y - yy * 4 + yx * 4);
        c.lineTo(x - yx * 4 + yy * 4, y - yy * 4 - yx * 4);
        c.fill();
      }
    }
    c.restore();
  }

  // Atlasın soluk kareleri. Haritanın dışına da taşar, geniş ekran boş kalmaz.
  #cizelge(c) {
    const aralik = 100 * this.olcek;
    c.strokeStyle = SOLUK;
    c.lineWidth = 0.5;
    c.beginPath();
    for (let x = this.solX % aralik; x < this.en; x += aralik) {
      c.moveTo(x, 0);
      c.lineTo(x, this.boy);
    }
    for (let y = this.ustY % aralik; y < this.boy; y += aralik) {
      c.moveTo(0, y);
      c.lineTo(this.en, y);
    }
    c.stroke();
  }

  // Süs yıldızları. Mağara Uçuşu'ndaki gibi tohumlu rastgelelik: her çizimde aynı yerdeler.
  #yildizlar(c) {
    let tohum = this.bolum.ev.x * 1000 + this.bolum.ev.y;
    const rastgele = () => {
      tohum = (tohum * 48271) % 2147483647;
      return tohum / 2147483647;
    };
    c.strokeStyle = "rgba(42, 40, 51, 0.45)";
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 70; i++) {
      const { x, y } = this.ekrana((rastgele() * 2 - 0.5) * HARITA, (rastgele() * 2 - 0.5) * HARITA);
      const r = 1 + rastgele() * 2;
      c.moveTo(x - r, y);
      c.lineTo(x + r, y);
      c.moveTo(x, y - r);
      c.lineTo(x, y + r);
    }
    c.stroke();
  }

  #halkalar(c, g) {
    const { x, y } = this.ekrana(g.x, g.y);
    c.save();
    c.strokeStyle = "rgba(42, 40, 51, 0.4)";
    c.lineWidth = 1;
    c.setLineDash([1.5, 4]);
    for (const ivme of HALKALAR) {
      const r = Math.sqrt(g.cekim / ivme); // ivme = cekim / r²  ->  r = √(cekim / ivme)
      if (r < g.r + 8) continue;
      c.beginPath();
      c.arc(x, y, r * this.olcek, 0, TAM_TUR);
      c.stroke();
    }
    c.restore();
  }

  #gezegen(c, g, boya) {
    const { x, y } = this.ekrana(g.x, g.y);
    const r = g.r * this.olcek;
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, TAM_TUR);
    c.fillStyle = boya;
    c.fill();

    // Gölge: gezegenin içinde ama sola yukarı kaymış bir dairenin DIŞINDA kalan hilali tara.
    // "evenodd" iki şeklin üst üste geldiği yeri boş sayar, geriye hilal kalır.
    c.save();
    c.clip();
    c.beginPath();
    c.rect(x - 2 * r, y - 2 * r, 4 * r, 4 * r);
    c.arc(x - r * 0.35, y - r * 0.35, r, 0, TAM_TUR);
    c.clip("evenodd");
    c.strokeStyle = MUREKKEP;
    c.lineWidth = 1;
    c.beginPath();
    for (let k = -2 * r; k < 2 * r; k += 4) {
      c.moveTo(x + k - r, y + r);
      c.lineTo(x + k + r, y - r);
    }
    c.stroke();
    c.restore();

    c.strokeStyle = MUREKKEP;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(x, y, r, 0, TAM_TUR);
    c.stroke();
    c.restore();
  }

  #hedef(c, hedef) {
    const { x, y } = this.ekrana(hedef.x, hedef.y);
    const r = hedef.r * this.olcek;
    c.save();
    c.fillStyle = "rgba(181, 52, 42, 0.10)";
    c.strokeStyle = MUREKKEP;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y, r, 0, TAM_TUR);
    c.fill();
    c.setLineDash([6, 4]);
    c.stroke();
    c.setLineDash([]);
    this.#pusulaGulu(c, x, y, r * 0.8);
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
  }

  // Eski haritalardaki sekiz kollu pusula gülü. Yalnızca yolu hazırlar; çağıran boyar.
  #pusulaGulu(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const kol = i % 2 === 1 ? 0.24 : i % 4 === 0 ? 1 : 0.55;
      const aci = (i / 16) * TAM_TUR;
      c.lineTo(x + Math.cos(aci) * r * kol, y + Math.sin(aci) * r * kol);
    }
    c.closePath();
  }

  #etiket(c, { ad, x, y, r }, usteYaz) {
    const yer = this.ekrana(x, y);
    const altinda = yer.y + r * this.olcek + 15;
    const ustunde = yer.y - r * this.olcek - 7;
    // İstenen yanda yer yoksa öbür yana yaz.
    const yaziY = (usteYaz && ustunde > 14) || altinda > this.boy - 4 ? ustunde : altinda;
    c.font = "italic 13px Georgia, 'Times New Roman', serif";
    c.textAlign = "center";
    c.lineWidth = 4;
    c.strokeStyle = KAGIT; // yazının arkasındaki çizgileri örter
    c.strokeText(ad, yer.x, yaziY);
    c.fillStyle = MUREKKEP;
    c.fillText(ad, yer.x, yaziY);
  }
}
