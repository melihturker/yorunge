// testler.js — test.html açılınca çalışan testler. pytest'in çok küçük bir kopyası gibi.

import { BOLUMLER } from "./bolumler.js";
import { Cizer } from "./cizim.js";
import { enGenisYer, tara } from "./cozucu.js";
import { Kayit } from "./kayit.js";
import {
  ADIM, EN_COK_ADIM, EN_YAKIN, GUC_ALTI, GUC_USTU, HARITA, ONIZLEME_ADIMI, Oyun, SONDA_R, Ucus,
  cekenler, degmeAni, ivmeYaz, nisanYap, uzunluk, verletAdimi, yildiz, yolHesapla,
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

const sahteDepo = (ilk = null) => ({
  yazi: ilk,
  getItem() { return this.yazi; },
  setItem(_, yazi) { this.yazi = yazi; },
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
    const { oran, pay, nisan } = tara(bolum);
    dogrula(pay >= EN_AZ_PAY, `pay ${pay}, isabet %${(oran * 100).toFixed(2)}`);
    // Bulunan atışı oyunun kendisinde de dene.
    const oyun = new Oyun(bolum);
    oyun.firlat(nisan);
    while (oyun.ucus) oyun.adim();
    dogrula(oyun.kazandi, "çözücünün atışı oyunda tutmadı");
    // İlk bölümden sonra doğrudan hedefe nişan almak yetmemeli, yoksa yerçekimi süs olur.
    if (i > 0) dogrula(!duzAtisTutuyor(bolum), "hedefe dümdüz atış tutuyor");
    return `isabet %${(oran * 100).toFixed(1)}, pay ${pay}, örnek ${nisan.x}, ${nisan.y}`;
  });
});

function duzAtisTutuyor(bolum) {
  const dx = bolum.hedef.x - bolum.ev.x;
  const dy = bolum.hedef.y - bolum.ev.y;
  const boy = uzunluk(dx, dy);
  for (let guc = GUC_ALTI + 1; guc <= GUC_USTU; guc++) {
    const nisan = nisanYap((dx / boy) * guc, (dy / boy) * guc);
    if (nisan && yolHesapla(bolum, nisan).ucus.durum === "hedef") return true;
  }
  return false;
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
