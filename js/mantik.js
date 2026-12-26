// mantik.js — Oyunun fiziği ve kuralları: vektörler, yerçekimi, uçuş, çarpma ve atış sayma.
//
// Bu dosya ekranı, fareyi, tarayıcıyı BİLMEZ; sadece sayılarla çalışır. Bu yüzden gerçek uçuş,
// nişan çizgisi, çözücü ve testler AYNI hesabı kullanır: hepsi aşağıdaki Ucus sınıfından geçer.
//
// Birimler: gökyüzü haritası 1000 x 1000 birimdir. x sağa, y AŞAĞI doğru artar. Süre saniyedir.
//
// AYNI ATIŞ, AYNI YOL: +, -, *, / ve Math.sqrt'ın sonucu her cihazda son basamağına kadar aynıdır.
// Math.sin, Math.cos ve Math.hypot için böyle bir söz yoktur; o yüzden bu dosyada kullanılmazlar.

export const HARITA = 1000;          // haritanın eni ve boyu
export const ADIM = 1 / 120;         // sabit zaman adımı (saniye). Ekranın hızına bağlı DEĞİL
export const EN_COK_ADIM = 14 * 120; // 14 saniye: süre dolması
export const TASMA = 400;            // sonda haritanın bu kadar dışına çıkarsa kaybolur
export const SONDA_R = 6;            // sondanın yarıçapı
export const MEKTUP_R = 24;          // sonda mektuba bu kadar yaklaşınca (artı kendi yarıçapı) onu alır
export const EN_YAKIN = 15;          // çekim formülündeki uzaklığın alt sınırı (ivmeYaz'a bak)

export const GUC_USTU = 100;         // en uzun nişan oku
export const GUC_ALTI = 10;          // bundan kısa çekiş atış sayılmaz: vazgeçme payı
export const HIZ_KATSAYISI = 4.5;    // güç 100 -> 450 birim/saniye

export const ONIZLEME_ADIMI = 100;   // nişan çizgisi uçuşun yalnızca ilk 100 adımını gösterir

// ---------- Vektörler ----------
// Vektör = yönü ve boyu olan ok. Biz onu iki sayıyla tutuyoruz: {x, y}. Boyu Pisagor'dan gelir.

export const uzunluk = (x, y) => Math.sqrt(x * x + y * y);

// Sürüklemeden gelen ondalıklı oku oyunun kullandığı TAM SAYILI nişana çevirir.
// Nişan tam sayı olunca {x: 40, y: -52} her cihazda tam olarak aynı atıştır; ayrıca olası bütün
// atışlar sayılabilir hale gelir, çözücü hepsini tek tek dener. Çok kısaysa null döner.
export function nisanYap(x, y) {
  const boy = uzunluk(x, y);
  const oran = boy > GUC_USTU ? GUC_USTU / boy : 1; // çok uzunsa yönünü bozmadan kısalt
  // trunc, sıfıra doğru yuvarlar: böylece yuvarlama oku yeniden GUC_USTU'nun üstüne çıkaramaz.
  // "+ 0" çirkin -0 değerini 0 yapar.
  const nisan = { x: Math.trunc(x * oran) + 0, y: Math.trunc(y * oran) + 0 };
  return uzunluk(nisan.x, nisan.y) < GUC_ALTI ? null : nisan;
}

// ---------- Yerçekimi ----------
// Newton: ivme = çekim / uzaklık². Yönü gezegenin merkezine doğrudur.
// Gezegenin "cekim" sayısı fizikteki G·M'dir (kütle çarpı evrensel sabit); ikisini ayırmamız gerekmez.
//
// Yön oku (dx/r, dy/r) olduğu için  ax = (cekim / r²) · (dx / r) = cekim · dx / r³  olur.
//
// PATLAMA ÖNLEMİ: r sıfıra yaklaşınca 1/r² sonsuza gider ve sonda ışınlanırcasına fırlardı.
// Bu yüzden formülde r'yi EN_YAKIN'dan küçük almıyoruz. Gezegenlerin yarıçapı bundan büyük, yani
// normal uçuşu hiç etkilemez; çarpma denetimi de sondayı zaten yüzeyde durdurur. Bu ikinci emniyet.
export function ivmeYaz(s, gezegenler) {
  let ax = 0;
  let ay = 0;
  for (const g of gezegenler) {
    const dx = g.x - s.x;
    const dy = g.y - s.y;
    const r = Math.max(uzunluk(dx, dy), EN_YAKIN);
    const carpan = g.cekim / (r * r * r);
    ax += dx * carpan; // birden çok gezegenin çekimi toplanır: vektör toplama
    ay += dy * carpan;
  }
  s.ax = ax;
  s.ay = ay;
}

// ---------- Sayısal integrasyon ----------
// İvme sürekli değişir, ama bilgisayar yolu küçük adımlarla hesaplar. Üç yaygın yöntem:
//
//   Euler:              konum += hız·dt;  hız += ivme·dt       (ikisi de adımın BAŞINDAKİ değerle)
//                       Yörüngeye her turda enerji ekler, sonda yavaş yavaş dışarı açılır.
//   Yarı-örtük Euler:   hız += ivme·dt;   konum += YENİ hız·dt
//                       Sadece sıra değişti ama enerji artık birikerek bozulmaz. Yine de tur boyunca
//                       dalgalanır; adımı yarıya indirince bu hata yalnızca yarıya iner.
//   Hız Verlet:         yarım hız, tam konum, yarım hız.
//                       Enerjiyi o da korur; adımı yarıya indirince hata DÖRTTE BİRE iner.
//                       İvmeyi sakladığımız için adım başına yine tek çekim hesabı yapar.
//
// Bu yüzden Verlet kullanıyoruz. Üçünün yarışı testler.js'te.
//
// s: { x, y, vx, vy, ax, ay }. Yeni nesne üretmek yerine s'yi değiştirir; çözücü bunu
// milyonlarca kez çağırdığı için hız önemli.
export function verletAdimi(s, gezegenler, dt) {
  s.vx += s.ax * dt * 0.5;
  s.vy += s.ay * dt * 0.5;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  ivmeYaz(s, gezegenler); // yeni yerdeki çekim
  s.vx += s.ax * dt * 0.5;
  s.vy += s.ay * dt * 0.5;
}

// ---------- Çarpma ----------

// (x1,y1)'den (x2,y2)'ye giden çizgi parçası çembere ilk ne zaman değer?
// 0 = adımın başı, 1 = sonu, null = değmiyor.
// Yalnızca adımın sonuna baksaydık hızlı bir sonda küçük bir gezegenin içinden atlayabilirdi.
export function degmeAni(x1, y1, x2, y2, cember, yaricap) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const mx = x1 - cember.x;
  const my = y1 - cember.y;
  // |m + t·d|² = yarıçap² ikinci derece denklemi: a·t² + 2b·t + c = 0
  const a = dx * dx + dy * dy;
  const b = mx * dx + my * dy;
  const c = mx * mx + my * my - yaricap * yaricap;
  if (c <= 0) return 0;                  // zaten içeride
  if (b >= 0 || a === 0) return null;    // uzaklaşıyor ya da hiç kıpırdamıyor
  const delta = b * b - a * c;
  if (delta < 0) return null;            // çizgi çemberi ıskalıyor
  const t = (-b - Math.sqrt(delta)) / a;
  return t <= 1 ? t : null;
}

// ---------- Hareketli gezegenler ----------
// Bölümde "tur" yazan gezegen bir merkezin çevresinde döner: tur: { x, y, sure, yon }.
// Gezegenler sonda KALKINCA harekete geçer, nişan alırken başlangıç yerlerinde bekler. Böylece aynı
// nişan her zaman aynı yolu verir ve önceki atışın izi bir sonrakini düzeltmeye yarar.
//
// Bir noktayı merkezin çevresinde a açısı kadar döndürmek:
//   yeni x = x·cos a - y·sin a      yeni y = x·sin a + y·cos a
// Her adımda aynı küçük açıyla döndürüyoruz. cos ve sin'i Math'ten almıyoruz (dosyanın başına bak);
// t = tan(a/2) bilinince ikisi de dört işlemle bulunur:
//   cos a = (1 - t²) / (1 + t²)     sin a = 2t / (1 + t²)
// Bu ikisinin kareleri toplamı her zaman 1'dir, yani gezegen dönerken merkeze yaklaşıp uzaklaşmaz.
function donusOku({ sure, yon }) {
  const yarimAci = (Math.PI * ADIM) / sure;            // a/2: tam tur 2π, bir turda sure/ADIM adım var
  const t = yon * (yarimAci + (yarimAci * yarimAci * yarimAci) / 3); // küçük açıda tan(h) ≈ h + h³/3
  return { cos: (1 - t * t) / (1 + t * t), sin: (2 * t) / (1 + t * t) };
}

// Yerçekimi olan her şey: sondanın kalktığı gezegen de çeker. Bölüm verisi hiç değişmesin diye
// hareketli gezegenlerin kopyasını veriyoruz; duranların kopyasına gerek yok.
export const cekenler = (bolum) => [bolum.ev, ...bolum.gezegenler].map((g) => (
  g.tur ? { ...g, eskiX: g.x, eskiY: g.y, donus: donusOku(g.tur) } : g
));

// Hareketli gezegenleri bir adım ilerletir. Önceki yerleri çarpma denetimi için saklanır.
export function gezegenleriIlerlet(gezegenler) {
  for (const g of gezegenler) {
    if (!g.tur) continue;
    const x = g.x - g.tur.x; // merkezden gezegene ok
    const y = g.y - g.tur.y;
    g.eskiX = g.x;
    g.eskiY = g.y;
    g.x = g.tur.x + x * g.donus.cos - y * g.donus.sin;
    g.y = g.tur.y + x * g.donus.sin + y * g.donus.cos;
  }
}

// Gezegenlerin kalkıştan "adim" adım sonraki yerleri: çizim ve testler için.
export function gezegenlerSonra(bolum, adim) {
  const gezegenler = cekenler(bolum);
  for (let i = 0; i < adim; i++) gezegenleriIlerlet(gezegenler);
  return gezegenler;
}

// ---------- Uçuş ----------

// Tek bir atış. durum: "ucuyor", "hedef", "carpti", "kayboldu" ya da "sure".
export class Ucus {
  constructor(bolum, nisan) {
    this.bolum = bolum;
    this.gezegenler = cekenler(bolum);
    this.adimSayisi = 0;
    this.durum = "ucuyor";
    this.carpilan = null; // çarpınca: hangi gezegen
    this.mektuplar = bolum.mektuplar ?? []; // mektubu olmayan bölümde boş liste
    this.alinan = new Set(); // bu atışta alınan mektupların sıra numaraları. Python: set

    // Sonda, evin yüzeyinde nişan alınan taraftan kalkar.
    const { ev, hedef } = bolum;
    const boy = uzunluk(nisan.x, nisan.y);
    const uzak = ev.r + SONDA_R + 1; // +1: kalkarken eve çarpmış sayılmasın
    this.s = {
      x: ev.x + (nisan.x / boy) * uzak,
      y: ev.y + (nisan.y / boy) * uzak,
      vx: nisan.x * HIZ_KATSAYISI,
      vy: nisan.y * HIZ_KATSAYISI,
      ax: 0,
      ay: 0,
    };
    ivmeYaz(this.s, this.gezegenler);
    this.enYakin = uzunluk(hedef.x - this.s.x, hedef.y - this.s.y); // hedefe en çok ne kadar yaklaştı
  }

  // Bir sabit adım ilerler. Uçuş bittiyse hiçbir şey yapmaz.
  adim() {
    if (this.durum !== "ucuyor") return;
    const { s } = this;
    const { hedef } = this.bolum;
    const x1 = s.x;
    const y1 = s.y;
    // Önce gezegenler: Verlet, çekimi adımın SONUNDAKİ yerlere göre hesaplar. Adımın başındaki
    // çekim ise bir önceki adımdan s.ax, s.ay içinde zaten duruyor.
    gezegenleriIlerlet(this.gezegenler);
    verletAdimi(s, this.gezegenler, ADIM);
    this.adimSayisi++;

    // Bu adımda ilk neye değdi? Hem hedefe hem gezegene değdiyse önce hangisi geldiyse o sayılır.
    let ilk = degmeAni(x1, y1, s.x, s.y, hedef, hedef.r);
    if (ilk !== null) this.durum = "hedef";
    for (const g of this.gezegenler) {
      // Gezegen de kıpırdadıysa sondanın hareketine GEZEGENDEN bakarız: gezegen duruyormuş gibi olur,
      // onun kayması sondanın başlangıcına eklenir. (Yan yana iki trenden birinden öbürüne bakmak gibi.)
      const kaymaX = g.tur ? g.x - g.eskiX : 0;
      const kaymaY = g.tur ? g.y - g.eskiY : 0;
      const an = degmeAni(x1 + kaymaX, y1 + kaymaY, s.x, s.y, g, g.r + SONDA_R);
      if (an !== null && (ilk === null || an < ilk)) {
        ilk = an;
        this.durum = "carpti";
        this.carpilan = g;
      }
    }

    if (ilk !== null) {
      // Sondayı tam değdiği noktada bırak, gezegenin içine gömülmesin.
      s.x = x1 + (s.x - x1) * ilk;
      s.y = y1 + (s.y - y1) * ilk;
    } else if (s.x < -TASMA || s.y < -TASMA || s.x > HARITA + TASMA || s.y > HARITA + TASMA) {
      this.durum = "kayboldu";
    } else if (this.adimSayisi >= EN_COK_ADIM) {
      this.durum = "sure";
    }

    // Mektuplar yolu hiç etkilemez, yalnızca üzerinden geçildi mi diye bakılır. s, çarpma anına
    // geri alınmış olabilir; o yüzden bu denetim en sonda: gezegenin arkasındaki mektup alınmaz.
    this.mektuplar.forEach((m, i) => {
      if (!this.alinan.has(i) && degmeAni(x1, y1, s.x, s.y, m, MEKTUP_R + SONDA_R) !== null) this.alinan.add(i);
    });
    this.enYakin = Math.min(this.enYakin, uzunluk(hedef.x - s.x, hedef.y - s.y));
  }
}

export const hepsiAlindi = ({ mektuplar, alinan }) => alinan.size === mektuplar.length;

// Uçuşu baştan sona (ya da ilk "adimSiniri" adımını) hesaplar ve geçtiği noktaları verir.
export function yolHesapla(bolum, nisan, adimSiniri = EN_COK_ADIM) {
  const ucus = new Ucus(bolum, nisan);
  const noktalar = [{ x: ucus.s.x, y: ucus.s.y }];
  while (ucus.durum === "ucuyor" && ucus.adimSayisi < adimSiniri) {
    ucus.adim();
    noktalar.push({ x: ucus.s.x, y: ucus.s.y });
  }
  return { ucus, noktalar };
}

// ---------- Bir bölümün oynanışı ----------

const SAKLANAN_IZ = 3;

export class Oyun {
  constructor(bolum) {
    this.bolum = bolum;
    this.sifirla();
  }

  sifirla() {
    this.atis = 0;         // kaçıncı atıştayız
    this.ucus = null;      // havadaki sonda; yoksa null
    this.iz = [];          // havadaki sondanın geçtiği noktalar
    this.izler = [];       // önceki atışlar, en yenisi sonda: { noktalar, durum }
    this.sonNisan = null;
    this.sonUcus = null;   // biten son uçuş: mesajı yazmak için
    this.kazandi = false;
  }

  // Atış yapıldıysa true döner.
  firlat(nisan) {
    if (!nisan || this.ucus || this.kazandi) return false;
    this.atis++;
    this.sonNisan = nisan;
    this.ucus = new Ucus(this.bolum, nisan);
    this.iz = [{ x: this.ucus.s.x, y: this.ucus.s.y }];
    return true;
  }

  adim() {
    if (!this.ucus) return;
    this.ucus.adim();
    this.iz.push({ x: this.ucus.s.x, y: this.ucus.s.y });
    if (this.ucus.durum !== "ucuyor") this.#bitir(this.ucus.durum);
  }

  // Oyuncu beklemek istemezse atışı yarıda keser. Atış sayılır, izi kalır.
  vazgec() {
    if (this.ucus) this.#bitir("kesildi");
  }

  #bitir(durum) {
    this.izler = [...this.izler, { noktalar: this.iz, durum }].slice(-SAKLANAN_IZ);
    const { carpilan, enYakin, adimSayisi, mektuplar, alinan } = this.ucus;
    this.sonUcus = { durum, carpilan, enYakin, adimSayisi, mektuplar, alinan };
    this.kazandi = durum === "hedef";
    this.ucus = null;
    this.iz = [];
  }
}

// 1 atış: 3 yıldız, 2 ya da 3 atış: 2 yıldız, daha çoğu: 1 yıldız.
export const yildiz = (atis) => (atis <= 1 ? 3 : atis <= 3 ? 2 : 1);
