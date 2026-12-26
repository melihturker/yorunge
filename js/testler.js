// testler.js — test.html açılınca çalışan testler. pytest'in çok küçük bir kopyası gibi.

import { BOLUMLER } from "./bolumler.js";
import { Cizer } from "./cizim.js";
import { enGenisYer, tara } from "./cozucu.js";
import { Kayit } from "./kayit.js";
import {
  ADIM, EN_COK_ADIM, EN_YAKIN, GUC_ALTI, GUC_USTU, HARITA, MEKTUP_R, ONIZLEME_ADIMI, Oyun, SONDA_R, Ucus,
  cekenler, degmeAni, gezegenleriIlerlet, gezegenlerSonra, hepsiAlindi, ivmeYaz, nisanYap, uzunluk, verletAdimi, yildiz, yolHesapla,
} from "./mantik.js";

const testler = [];
const test = (ad, fonksiyon) => testler.push({ ad, fonksiyon });

function dogrula(kosul, mesaj) {
  if (!kosul) throw new Error(mesaj);
}

function esit(gelen, beklenen, mesaj = "") {
  // Dizileri === ile karşılaştırmak içeriğe bakmaz; bu yüzden yazıya çevirip karşılaştırıyoruz.
  const [g, b] = [JSON.stringify(gelen), JSON.stringify(beklenen)];
  dogrula(g === b, `${mesaj} beklenen ${b}, gelen ${g}`);
}

// Testlerin kendi küçük gökyüzü: bolumler.js değişince bu testler bozulmasın.
const GEZEGEN = { ad: "Deneme", x: 0, y: 0, r: 20, cekim: 4_000_000 };
const bolumYap = (ek = {}) => ({
  ev: { ad: "Ev", x: 100, y: 500, r: 30, cekim: 0 },
  hedef: { ad: "Hedef", x: 900, y: 500, r: 40 },
  gezegenler: [],
  ...ek,
});

// ---------- Vektörler ve nişan ----------

test("Vektörün boyu Pisagor'dan gelir", () => esit(uzunluk(3, -4), 5));

test("Nişan tam sayıdır, sınırı aşmaz, kısa çekiş atış sayılmaz", () => {
  esit(nisanYap(40.9, -52.7), { x: 40, y: -52 });
  esit(nisanYap(3, 4), null);
  esit(nisanYap(-0.5, 50), { x: 0, y: 50 });
  for (let i = 0; i < 360; i++) {
    const n = nisanYap(Math.cos(i) * 5000, Math.sin(i) * 5000);
    const boy = uzunluk(n.x, n.y);
    dogrula(Number.isInteger(n.x) && Number.isInteger(n.y), "tam sayı değil");
    dogrula(boy <= GUC_USTU && boy > GUC_USTU - 2, `boy ${boy}`);
  }
});

// ---------- Yerçekimi ----------

test("Çekim uzaklığın karesiyle azalır ve merkeze doğrudur", () => {
  const yakin = { x: 100, y: 0 };
  const uzak = { x: 200, y: 0 };
  ivmeYaz(yakin, [GEZEGEN]);
  ivmeYaz(uzak, [GEZEGEN]);
  dogrula(yakin.ax < 0 && yakin.ay === 0, "yön yanlış");
  dogrula(Math.abs(yakin.ax / uzak.ax - 4) < 1e-12, `oran ${yakin.ax / uzak.ax}`);
});

test("Eşit iki gezegenin tam ortasında çekimler birbirini götürür", () => {
  const s = { x: 0, y: 0 };
  ivmeYaz(s, [{ ...GEZEGEN, x: -150 }, { ...GEZEGEN, x: 150 }]);
  esit([s.ax, s.ay], [0, 0]);
});

test("Gezegenin merkezinde bile hesap patlamaz", () => {
  const enBuyuk = GEZEGEN.cekim / EN_YAKIN ** 2;
  for (const x of [0, 1e-9, 0.1, 5, EN_YAKIN]) {
    const s = { x, y: 0 };
    ivmeYaz(s, [GEZEGEN]);
    dogrula(Number.isFinite(s.ax) && Math.abs(s.ax) <= enBuyuk * 1.000001, `x=${x}: ivme ${s.ax}`);
  }
});

// ---------- Sayısal yöntemlerin yarışı ----------
// Oyun yalnızca Verlet kullanır; öbür ikisi karşılaştırma için burada.

function eulerAdimi(s, gezegenler, dt) {
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.vx += s.ax * dt; // eski yerdeki ivme
  s.vy += s.ay * dt;
  ivmeYaz(s, gezegenler);
}

function yariOrtukAdim(s, gezegenler, dt) {
  s.vx += s.ax * dt;
  s.vy += s.ay * dt;
  s.x += s.vx * dt; // YENİ hız
  s.y += s.vy * dt;
  ivmeYaz(s, gezegenler);
}

const YONTEMLER = { "Euler": eulerAdimi, "Yarı-örtük": yariOrtukAdim, "Verlet": verletAdimi };

// Enerji = hareket enerjisi + konum enerjisi (kütle 1 sayılıyor). Gerçekte hiç değişmemeli.
const enerji = (s) => (s.vx ** 2 + s.vy ** 2) / 2 - GEZEGEN.cekim / uzunluk(s.x, s.y);

// En yakın noktası 100, en uzak noktası 300 birim olan elips yörünge.
const YARI_EKSEN = 200;
const PERIYOT = 2 * Math.PI * Math.sqrt(YARI_EKSEN ** 3 / GEZEGEN.cekim); // Kepler'in 3. yasası
function elips() {
  const s = { x: 300, y: 0, vx: 0, vy: Math.sqrt(GEZEGEN.cekim * (2 / 300 - 1 / YARI_EKSEN)) };
  ivmeYaz(s, [GEZEGEN]);
  return s;
}

// 20 tur boyunca enerjinin başlangıçtan en çok ne kadar ayrıldığı (yüzde).
function enerjiKaymasi(yontem) {
  const s = elips();
  const ilk = enerji(s);
  let enCok = 0;
  for (let i = 0; i < (20 * PERIYOT) / ADIM; i++) {
    yontem(s, [GEZEGEN], ADIM);
    enCok = Math.max(enCok, Math.abs((enerji(s) - ilk) / ilk) * 100);
  }
  return enCok;
}

// Tam bir tur sonra başladığı noktadan ne kadar uzakta? Gerçekte 0 olmalı: yörünge kapanır.
function kapanmaHatasi(yontem, turBasinaAdim) {
  const s = elips();
  for (let i = 0; i < turBasinaAdim; i++) yontem(s, [GEZEGEN], PERIYOT / turBasinaAdim);
  return uzunluk(s.x - 300, s.y);
}

test("Enerji: 20 turda Verlet neredeyse hiç kaymaz, Euler bozulur", () => {
  const kayma = Object.fromEntries(Object.entries(YONTEMLER).map(([ad, y]) => [ad, enerjiKaymasi(y)]));
  dogrula(kayma.Verlet < 0.2, `Verlet %${kayma.Verlet}`);
  dogrula(kayma["Yarı-örtük"] > kayma.Verlet, "yarı-örtük Verlet'ten iyi çıktı");
  dogrula(kayma.Euler > 20, `Euler %${kayma.Euler}`);
  return Object.entries(kayma).map(([ad, k]) => `${ad} %${k.toFixed(3)}`).join(", ");
});

test("Kapalı yörünge: Verlet'te bir tur başladığı yere döner", () => {
  const n = Math.round(PERIYOT / ADIM);
  const hata = Object.fromEntries(Object.entries(YONTEMLER).map(([ad, y]) => [ad, kapanmaHatasi(y, n)]));
  dogrula(hata.Verlet < 3, `Verlet ${hata.Verlet} birim`);
  dogrula(hata.Euler > 10 * hata.Verlet, `Euler ${hata.Euler} birim`);
  return Object.entries(hata).map(([ad, h]) => `${ad} ${h.toFixed(2)} birim`).join(", ");
});

test("Adımı yarıya indirince Verlet'in hatası dörtte bire iner", () => {
  const oran = kapanmaHatasi(verletAdimi, 1000) / kapanmaHatasi(verletAdimi, 2000);
  dogrula(oran > 3.5 && oran < 4.5, `oran ${oran}`);
  return `oran ${oran.toFixed(2)}`;
});

// ---------- Çarpma ----------

test("Çizgi parçası çembere doğru anda değer", () => {
  const cember = { x: 50, y: 0 };
  esit(degmeAni(0, 0, 100, 0, cember, 10), 0.4);
  esit(degmeAni(0, 0, 30, 0, cember, 10), null, "yetişmiyor:");
  esit(degmeAni(0, 20, 100, 20, cember, 10), null, "yanından geçiyor:");
  esit(degmeAni(70, 0, 100, 0, cember, 10), null, "uzaklaşıyor:");
  esit(degmeAni(50, 0, 60, 0, cember, 10), 0, "içeride:");
});

test("Hızlı sonda küçük gezegenin içinden atlayamaz", () => {
  // Bir adımda 1000 birim gidiyor; adımın iki ucu da gezegenin dışında.
  esit(degmeAni(-500, 0, 500, 0, GEZEGEN, 20), 0.48);
});

// ---------- Uçuş ----------

test("Çekim yokken sonda dümdüz gider ve hedefe ulaşır", () => {
  const { ucus, noktalar } = yolHesapla(bolumYap(), { x: 60, y: 0 });
  esit(ucus.durum, "hedef");
  dogrula(noktalar.every((n) => n.y === 500), "yol eğrildi");
});

test("Uçuş dört ayrı biçimde bitebilir", () => {
  const engel = { ad: "Engel", x: 500, y: 500, r: 50, cekim: 0 };
  const carpan = yolHesapla(bolumYap({ gezegenler: [engel] }), { x: 60, y: 0 }).ucus;
  esit([carpan.durum, carpan.carpilan.ad], ["carpti", "Engel"]);
  dogrula(Math.abs(uzunluk(carpan.s.x - 500, carpan.s.y - 500) - 50 - SONDA_R) < 1e-6, "yüzeyde durmadı");

  esit(yolHesapla(bolumYap(), { x: -60, y: 0 }).ucus.durum, "kayboldu");
  const yavas = yolHesapla(bolumYap(), { x: 0, y: 12 }).ucus; // 14 saniyede 756 birim: hâlâ haritada
  esit([yavas.durum, yavas.adimSayisi], ["sure", EN_COK_ADIM]);
});

test("Ağır evden zayıf atılan sonda geri düşer: kaçış hızı", () => {
  const ev = { ad: "Ev", x: 100, y: 500, r: 30, cekim: 1_000_000 };
  const { ucus } = yolHesapla(bolumYap({ ev }), { x: 40, y: 0 });
  esit([ucus.durum, ucus.carpilan?.ad], ["carpti", "Ev"]);
});

test("Nişan çizgisi gerçek uçuşla birebir aynıdır", () => {
  for (const bolum of BOLUMLER) {
    const nisan = { x: 37, y: -61 };
    const cizgi = yolHesapla(bolum, nisan, ONIZLEME_ADIMI).noktalar;
    const oyun = new Oyun(bolum);
    oyun.firlat(nisan);
    while (oyun.ucus) oyun.adim();
    const iz = oyun.izler[0].noktalar;
    esit(cizgi, iz.slice(0, cizgi.length), bolum.ad); // yuvarlama payı yok: tam eşitlik
  }
});

test("Bu cihaz da herkesle aynı yolu hesaplıyor", () => {
  // Beklenen sayılar oyundan kopyalanmadı: aynı 300 adım Python'da ayrıca hesaplandı. Bütün
  // basamaklar tutmalı. (Fiziği bilerek değiştirirsen bu iki sayıyı da yenilemen gerekir.)
  const bolum = bolumYap({ gezegenler: [{ ad: "Ağır", x: 500, y: 620, r: 40, cekim: 5_000_000 }] });
  const { s } = yolHesapla(bolum, { x: 55, y: -20 }, 300).ucus;
  esit([s.x, s.y], [828.3869239806546, 426.91002974688513]);
});

// ---------- Hareketli gezegenler ----------

const DONEN = { ad: "Dönen", x: 500, y: 620, r: 40, cekim: 5_000_000, tur: { x: 500, y: 740, sure: 5, yon: -1 } };

test("Dönen gezegen merkeze hep aynı uzaklıkta kalır ve bir turda başa döner", () => {
  const bolum = bolumYap({ gezegenler: [DONEN] });
  const [, ceyrek] = gezegenlerSonra(bolum, 150); // 5 saniyelik turun çeyreği
  dogrula(uzunluk(ceyrek.x - 380, ceyrek.y - 740) < 1e-4, `çeyrek turda ${ceyrek.x}, ${ceyrek.y}`);
  const [, tam] = gezegenlerSonra(bolum, 600);
  dogrula(uzunluk(tam.x - 500, tam.y - 620) < 1e-4, `tam turda ${tam.x}, ${tam.y}`);
  const [, son] = gezegenlerSonra(bolum, EN_COK_ADIM);
  dogrula(Math.abs(uzunluk(son.x - 500, son.y - 740) - 120) < 1e-9, "merkeze uzaklığı değişti");
});

test("Gezegenler her atışta aynı yerden başlar", () => {
  const bolum = bolumYap({ gezegenler: [DONEN] });
  const once = JSON.stringify(bolum);
  const nisan = { x: 45, y: -10 };
  const ilk = yolHesapla(bolum, nisan).noktalar;
  esit(yolHesapla(bolum, nisan).noktalar, ilk, "ikinci atış:");
  esit(JSON.stringify(bolum), once, "bölüm verisi:");
});

test("Hızlı dönen gezegen sondanın içinden atlayamaz", () => {
  // Gezegen bir adımda 105 birim gidiyor ve adım sonlarında sondanın yolunun hep 52 birim uzağında.
  // Yalnızca adım sonlarına baksaydık hiç çarpmazdı.
  const aci = (7.5 * Math.PI) / 180;
  const hizli = {
    ad: "Hızlı", x: 600 + 400 * Math.cos(aci), y: 500 + 400 * Math.sin(aci), r: 20, cekim: 0,
    tur: { x: 600, y: 500, sure: 0.2, yon: 1 },
  };
  const { ucus } = yolHesapla(bolumYap({ gezegenler: [hizli] }), { x: 12, y: 0 });
  esit([ucus.durum, ucus.carpilan?.ad], ["carpti", "Hızlı"]);
});

test("Dönen gezegenle de her cihaz aynı yolu hesaplıyor", () => {
  // Beklenen sayılar yine Python'da ayrıca hesaplandı.
  const { s } = yolHesapla(bolumYap({ gezegenler: [DONEN] }), { x: 55, y: -20 }, 300).ucus;
  esit([s.x, s.y], [811.1799308718777, 392.8580727154896]);
});

// ---------- Oyun ----------

test("Atış sayılır, iz kalır, isabet bölümü bitirir", () => {
  const oyun = new Oyun(bolumYap());
  const ucur = () => { while (oyun.ucus) oyun.adim(); };
  esit(oyun.firlat(null), false);
  oyun.firlat({ x: 0, y: 60 });
  esit(oyun.firlat({ x: 60, y: 0 }), false, "uçarken ikinci atış:");
  ucur();
  esit([oyun.atis, oyun.kazandi, oyun.izler.length], [1, false, 1]);
  oyun.firlat({ x: 0, y: -60 });
  oyun.vazgec();
  esit([oyun.atis, oyun.izler.length, oyun.sonUcus.durum], [2, 2, "kesildi"]);
  oyun.firlat({ x: 60, y: 0 });
  ucur();
  esit([oyun.atis, oyun.kazandi], [3, true]);
  esit(oyun.firlat({ x: 60, y: 0 }), false, "bittikten sonra atış:");
  oyun.sifirla();
  esit([oyun.atis, oyun.izler.length, oyun.kazandi], [0, 0, false]);
});

test("Yıldızlar atış sayısına göre verilir", () => {
  esit([1, 2, 3, 4, 20].map(yildiz), [3, 2, 2, 1, 1]);
});

// ---------- Kayıt ----------

const sahteDepo = (ilerleme = null, mektuplar = null) => ({
  veri: { "yorunge-ilerleme": ilerleme, "yorunge-mektuplar": mektuplar },
  getItem(anahtar) { return this.veri[anahtar] ?? null; },
  setItem(anahtar, yazi) { this.veri[anahtar] = yazi; },
});

test("Kayıt en iyi sonucu saklar, bozuk kaydı atlar", () => {
  const depo = sahteDepo();
  const kayit = new Kayit(depo);
  kayit.bitti("a", 3);
  kayit.bitti("a", 5);
  esit(new Kayit(depo).enIyi("a"), 3);
  esit(new Kayit(depo).enIyi("toString"), null);
  esit(new Kayit(sahteDepo("{bozuk")).enIyi("a"), null);
  esit(new Kayit(sahteDepo('{"a":-1,"b":"x","c":2}')).enIyi("c"), 2);
  new Kayit(null).bitti("a", 1); // depo kapalı: hata vermemeli
});

test("Toplanan mektup kaydedilir ve sonradan kaybolmaz", () => {
  const depo = sahteDepo('{"a":2}'); // mektuplardan önceki sürümün kaydı
  const kayit = new Kayit(depo);
  esit([kayit.enIyi("a"), kayit.mektuplular.has("a")], [2, false], "eski kayıt:");
  kayit.bitti("a", 5, true);
  kayit.bitti("a", 1, false);
  const yeni = new Kayit(depo);
  esit([yeni.enIyi("a"), yeni.mektuplular.has("a")], [1, true]);
  for (const bozuk of ["{bozuk", '{"a":1}', "7", "null"]) esit(new Kayit(sahteDepo(null, bozuk)).mektuplular.size, 0, bozuk);
});

// ---------- Mektuplar ----------

test("Mektup üzerinden geçince alınır ve sondanın yolunu değiştirmez", () => {
  const gezegenler = [DONEN];
  const nisan = { x: 60, y: 0 };
  const mektupsuz = yolHesapla(bolumYap({ gezegenler }), nisan);
  esit([mektupsuz.ucus.alinan.size, hepsiAlindi(mektupsuz.ucus)], [0, true], "mektupsuz bölüm:");

  const yolda = mektupsuz.noktalar[60];
  const uzakta = { x: yolda.x, y: yolda.y - MEKTUP_R - SONDA_R - 10 };
  const { ucus, noktalar } = yolHesapla(bolumYap({ gezegenler, mektuplar: [uzakta, yolda] }), nisan);
  esit(noktalar, mektupsuz.noktalar, "yol:");
  esit([[...ucus.alinan], hepsiAlindi(ucus)], [[1], false]);
});

test("Gezegenin arkasındaki mektup alınmaz", () => {
  const engel = { ad: "Engel", x: 500, y: 500, r: 20, cekim: 0 };
  const { ucus } = yolHesapla(bolumYap({ gezegenler: [engel], mektuplar: [{ x: 560, y: 500 }] }), { x: 100, y: 0 });
  esit([ucus.durum, ucus.alinan.size], ["carpti", 0]);
});

test("Mektuplar her atışta yerine döner, varınca sayılır", () => {
  const oyun = new Oyun(bolumYap({ mektuplar: [{ x: 300, y: 500 }, { x: 600, y: 500 }] }));
  oyun.firlat({ x: 60, y: 0 });
  while (oyun.ucus.alinan.size < 1) oyun.adim();
  oyun.vazgec();
  esit(oyun.sonUcus.alinan.size, 1);
  oyun.firlat({ x: 60, y: 0 });
  esit(oyun.ucus.alinan.size, 0, "yeni atış:");
  while (oyun.ucus) oyun.adim();
  esit([oyun.kazandi, hepsiAlindi(oyun.sonUcus)], [true, true]);
});

// ---------- Bölümler ----------

test("Bölümlerin verisi düzgün", () => {
  esit(new Set(BOLUMLER.map((b) => b.id)).size, BOLUMLER.length, "id'ler farklı olmalı:");
  for (const { ad, ev, hedef, gezegenler } of BOLUMLER) {
    const hepsi = [ev, hedef, ...gezegenler];
    for (const c of hepsi) {
      const icinde = c.x - c.r >= 0 && c.y - c.r >= 0 && c.x + c.r <= HARITA && c.y + c.r <= HARITA;
      dogrula(icinde, `${ad}: ${c.ad} haritadan taşıyor`);
    }
    for (const g of gezegenler) dogrula(g.r > EN_YAKIN, `${ad}: ${g.ad} fazla küçük`);
    hepsi.forEach((a, i) => hepsi.slice(i + 1).forEach((b) => {
      dogrula(uzunluk(a.x - b.x, a.y - b.y) > a.r + b.r, `${ad}: ${a.ad} ile ${b.ad} iç içe`);
    }));
  }
});

test("Mektuplar boşlukta durur, hiçbir gezegen üstlerinden geçmez", () => {
  for (const bolum of BOLUMLER) {
    const gezegenler = cekenler(bolum);
    for (let adim = 0; adim <= EN_COK_ADIM; adim++) {
      for (const m of bolum.mektuplar ?? []) {
        for (const d of [bolum.hedef, ...gezegenler]) {
          dogrula(uzunluk(m.x - d.x, m.y - d.y) > d.r + MEKTUP_R, `${bolum.ad}: (${m.x}, ${m.y}) mektubu ${d.ad} ile iç içe`);
        }
        dogrula(Math.min(m.x, m.y) > MEKTUP_R && Math.max(m.x, m.y) < HARITA - MEKTUP_R, `${bolum.ad}: mektup taşıyor`);
      }
      if (!gezegenler.some((g) => g.tur)) break; // hiçbir şey kıpırdamıyor: bir kez bakmak yeter
      gezegenleriIlerlet(gezegenler);
    }
  }
});

test("Hareketli gezegenler uçuş boyunca hiçbir şeye değmez ve haritada kalır", () => {
  for (const bolum of BOLUMLER.filter((b) => b.gezegenler.some((g) => g.tur))) {
    const gezegenler = cekenler(bolum);
    for (let adim = 0; adim <= EN_COK_ADIM; adim++) {
      for (const g of gezegenler) {
        if (!g.tur) continue;
        const icinde = g.x - g.r >= 0 && g.y - g.r >= 0 && g.x + g.r <= HARITA && g.y + g.r <= HARITA;
        dogrula(icinde, `${bolum.ad}: ${g.ad} ${adim}. adımda haritadan taşıyor`);
        for (const d of [bolum.hedef, ...gezegenler]) {
          const bosluk = d === g ? 1 : uzunluk(g.x - d.x, g.y - d.y) - g.r - d.r;
          dogrula(bosluk > 0, `${bolum.ad}: ${g.ad} ${adim}. adımda ${d.ad} ile çarpışıyor`);
        }
      }
      gezegenleriIlerlet(gezegenler);
    }
  }
});

test("En geniş yer doğru bulunur", () => {
  const en = 2 * GUC_USTU + 1;
  const tablo = new Uint8Array(en * en);
  esit(enGenisYer(tablo), { pay: -1, nisan: null });
  for (let y = 48; y <= 52; y++) for (let x = -12; x <= -8; x++) tablo[(y + GUC_USTU) * en + x + GUC_USTU] = 1;
  esit(enGenisYer(tablo), { pay: 2, nisan: { x: -10, y: 50 } });
});

const EN_AZ_PAY = 2; // nişan her yöne en az 2 birim kayabilmeli
BOLUMLER.forEach((bolum, i) => {
  test(`Çözücü: ${i + 1}. ${bolum.ad} çözülüyor ve iğne deliği değil`, () => {
    const { oran, pay, nisan, mektuplu } = tara(bolum);
    dogrula(pay >= EN_AZ_PAY, `pay ${pay}, isabet %${(oran * 100).toFixed(2)}`);
    // Bulunan atışı oyunun kendisinde de dene.
    const oyun = new Oyun(bolum);
    oyun.firlat(nisan);
    while (oyun.ucus) oyun.adim();
    dogrula(oyun.kazandi, "çözücünün atışı oyunda tutmadı");
    // İlk bölümden sonra doğrudan hedefe nişan almak yetmemeli, yoksa yerçekimi süs olur.
    // Hareketli bölümde dönen gezegenin arasından düz geçmek de bir zamanlama çözümüdür; orada
    // güçlerin en çok onda birinde tutmasına izin var.
    const hareketli = bolum.gezegenler.some((g) => g.tur);
    const duz = duzIsabet(bolum);
    if (i > 0) dogrula(duz <= (hareketli ? 9 : 0), `hedefe dümdüz atış ${duz} ayrı güçte tutuyor`);
    // Gezegenler dursaydı aynı atış tutmamalı, yoksa hareket yalnızca süs olur.
    if (hareketli) {
      const donmus = { ...bolum, gezegenler: bolum.gezegenler.map((g) => ({ ...g, tur: undefined })) };
      dogrula(yolHesapla(donmus, nisan).ucus.durum !== "hedef", "gezegenler dursa da aynı atış tutuyor");
    }
    let not = `isabet %${(oran * 100).toFixed(1)}, pay ${pay}, örnek ${nisan.x}, ${nisan.y}`;
    // Mektuplar isteğe bağlı bir ek bulmaca: toplanabilmeli, ama en kolay atışla kendiliğinden gelmemeli.
    if (bolum.mektuplar) {
      dogrula(mektuplu.pay >= 1, `bütün mektuplar aynı atışta toplanamıyor ya da fazla dar: pay ${mektuplu.pay}`);
      dogrula(!hepsiAlindi(oyun.sonUcus), "en kolay atış bütün mektupları zaten topluyor");
      not += `; mektuplarla pay ${mektuplu.pay}, örnek ${mektuplu.nisan.x}, ${mektuplu.nisan.y}`;
    }
    return not;
  });
});

// Doğrudan hedefe bakan atış 90 güçten kaçında tutuyor?
function duzIsabet(bolum) {
  let isabet = 0;
  const dx = bolum.hedef.x - bolum.ev.x;
  const dy = bolum.hedef.y - bolum.ev.y;
  const boy = uzunluk(dx, dy);
  for (let guc = GUC_ALTI + 1; guc <= GUC_USTU; guc++) {
    const nisan = nisanYap((dx / boy) * guc, (dy / boy) * guc);
    if (nisan && yolHesapla(bolum, nisan).ucus.durum === "hedef") isabet++;
  }
  return isabet;
}

// ---------- Çizim ----------

test("Her bölüm her durumda hatasız çizilir", () => {
  const kutu = document.createElement("div");
  kutu.style.cssText = "width:300px;height:400px;position:absolute;left:-999px";
  const tuval = document.createElement("canvas");
  kutu.append(tuval);
  document.body.append(kutu);
  const cizer = new Cizer(tuval);
  for (const bolum of BOLUMLER) {
    const oyun = new Oyun(bolum);
    cizer.bolumKur(bolum);
    cizer.ciz(oyun, null);
    cizer.ciz(oyun, { x: 40, y: -40 });
    oyun.firlat({ x: 40, y: -40 });
    for (let i = 0; i < 50; i++) oyun.adim();
    cizer.ciz(oyun, null);
    oyun.vazgec();
    cizer.ciz(oyun, { x: 0, y: 50 });
  }
  const { x, y } = cizer.ekrana(HARITA / 2, HARITA / 2);
  esit([Math.round(x), Math.round(y)], [150, 200], "haritanın ortası tuvalin ortasında:");
  kutu.remove();
});

// ---------- Çalıştır ve sayfaya yaz ----------

const liste = document.querySelector("#sonuclar");
const ozet = document.querySelector("#ozet");
let kalan = 0;

for (const { ad, fonksiyon } of testler) {
  // Çözücü testleri uzun sürer: aralarda tarayıcıya sayfayı yenileyecek bir an bırak.
  await new Promise((devam) => setTimeout(devam));
  const satir = document.createElement("li");
  const baslangic = performance.now();
  try {
    const not = fonksiyon();
    const sure = Math.round(performance.now() - baslangic);
    satir.className = "gecti";
    satir.textContent = `GEÇTİ — ${ad}${not ? ` (${not})` : ""} · ${sure} ms`;
  } catch (hata) {
    kalan++;
    satir.className = "kaldi";
    satir.textContent = `KALDI — ${ad}: ${hata.message}`;
  }
  liste.append(satir);
}

ozet.textContent = kalan === 0 ? `${testler.length} testin hepsi geçti` : `${kalan} test kaldı`;
ozet.className = kalan === 0 ? "gecti" : "kaldi";
