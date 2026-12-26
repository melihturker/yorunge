// bolumler.js — Bölümler: yalnızca veri, hiç kural yok. Yeni bölüm eklemek için bir blok daha yaz.
//
//   id      adreste ve kayıtta kullanılır; sonradan DEĞİŞTİRME, yoksa oyuncunun ilerlemesi kaybolur
//   ev      sondanın kalktığı gezegen
//   hedef   varılacak rasathane; r büyüdükçe kolaylaşır
//   x, y    0-1000 arası, y aşağı doğru artar
//   r       yarıçap
//   cekim   yerçekimi gücü (G·M). r'den bağımsızdır: küçük ama ağır gezegen olabilir
//   tur     yalnızca hareketli gezegende: { x, y, sure, yon }. Gezegen (x, y) noktasının çevresinde
//           sure saniyede bir tur atar; yon 1 saat yönü, -1 tersi. Gezegenin kendi x, y'si kalkış anındaki yeridir
//
//   mektuplar  isteğe bağlı: [{ x, y }, ...]. Hepsi aynı atışta toplanmalı; bölümü bitirmek için şart değildir
//
// Değiştirdikten sonra test.html'i aç: çözücü bölümün çözülüp çözülmediğini ve payını söyler.

const ev = (x, y) => ({ ad: "Yuva", x, y, r: 34, cekim: 500_000 }); // 500_000: alt çizgi yalnızca okunsun diye

export const BOLUMLER = [
  {
    id: "ilk-mektup",
    ad: "İlk Mektup",
    ipucu: "Gökyüzünde bir yere bas, geriye çek ve bırak. Sonda çektiğin yönün tersine gider.",
    ev: ev(220, 700),
    hedef: { ad: "Rasathane", x: 740, y: 340, r: 75 },
    gezegenler: [{ ad: "Kestane", x: 700, y: 710, r: 62, cekim: 2_500_000 }],
  },
  {
    id: "golgede",
    ad: "Gölgede",
    ipucu: "Rasathane gezegenin arkasında. Yanından geç, yolunu bükmeyi gezegene bırak.",
    ev: ev(150, 560),
    hedef: { ad: "Rasathane", x: 830, y: 480, r: 58 },
    mektuplar: [{ x: 375, y: 355 }, { x: 510, y: 310 }],
    gezegenler: [{ ad: "Bakır", x: 540, y: 460, r: 85, cekim: 9_500_000 }],
  },
  {
    id: "s-harfi",
    ad: "S Harfi",
    ipucu: "Yolun önce bir yana, sonra öbür yana bükülür. Hızlı sonda az, yavaş sonda çok bükülür.",
    ev: ev(500, 890),
    hedef: { ad: "Rasathane", x: 500, y: 120, r: 72 },
    mektuplar: [{ x: 555, y: 715 }, { x: 470, y: 425 }],
    gezegenler: [
      { ad: "İncir", x: 390, y: 710, r: 75, cekim: 6_500_000 },
      { ad: "Yosun", x: 630, y: 310, r: 75, cekim: 9_000_000 },
    ],
  },
  {
    id: "set",
    ad: "Set",
    ipucu: "Gezegenlerin arasından geçilmez. Ağır Ayva'nın ucundan dolan, seni arkaya o döndürsün.",
    ev: ev(340, 800),
    hedef: { ad: "Rasathane", x: 300, y: 190, r: 70 },
    mektuplar: [{ x: 565, y: 590 }, { x: 570, y: 430 }],
    gezegenler: [
      { ad: "Tortu", x: 70, y: 500, r: 65, cekim: 500_000 },
      { ad: "Fındık", x: 225, y: 500, r: 82, cekim: 1_000_000 },
      { ad: "Ayva", x: 400, y: 500, r: 85, cekim: 12_000_000 },
    ],
  },
  {
    id: "bogaz",
    ad: "Boğaz",
    ipucu: "Kor, Ayaz'dan çok daha ağır. Aradan geçerken seni kendine çekecek; nişanını ona göre kaydır.",
    ev: ev(140, 850),
    hedef: { ad: "Rasathane", x: 820, y: 200, r: 70 },
    mektuplar: [{ x: 160, y: 700 }],
    gezegenler: [
      { ad: "Kor", x: 430, y: 390, r: 80, cekim: 9_500_000 },
      { ad: "Ayaz", x: 630, y: 640, r: 80, cekim: 4_000_000 },
      { ad: "Çakıl", x: 590, y: 370, r: 36, cekim: 1_000_000 },
    ],
  },
  {
    id: "bekci",
    ad: "Bekçi",
    ipucu: "Bekçi, sonda kalkınca dönmeye başlar. Oklar birer saniye arayla nerede olacağını gösterir.",
    ev: ev(160, 820),
    hedef: { ad: "Rasathane", x: 700, y: 310, r: 62 },
    mektuplar: [{ x: 300, y: 740 }, { x: 575, y: 550 }],
    gezegenler: [
      { ad: "Bekçi", x: 755, y: 481, r: 60, cekim: 8_000_000, tur: { x: 700, y: 310, sure: 7, yon: 1 } },
    ],
  },
  {
    id: "donme-dolap",
    ad: "Dönme Dolap",
    ipucu: "İkisi karşılıklı döner. Vardığın anda nerede olacaklarını düşün; hız burada zamanlamadır.",
    ev: ev(500, 910),
    hedef: { ad: "Rasathane", x: 500, y: 110, r: 66 },
    mektuplar: [{ x: 575, y: 805 }, { x: 625, y: 250 }],
    gezegenler: [
      { ad: "Güz", x: 583, y: 650, r: 58, cekim: 4_500_000, tur: { x: 500, y: 490, sure: 7, yon: -1 } },
      { ad: "Bahar", x: 417, y: 330, r: 58, cekim: 4_500_000, tur: { x: 500, y: 490, sure: 7, yon: -1 } },
    ],
  },
  {
    id: "uydu",
    ad: "Uydu",
    ipucu: "Yolunu şimdi kapatan şey, sen oraya varana kadar çekilmiş olabilir.",
    ev: ev(110, 600),
    hedef: { ad: "Rasathane", x: 880, y: 420, r: 62 },
    mektuplar: [{ x: 220, y: 490 }, { x: 480, y: 340 }],
    gezegenler: [
      { ad: "Kiraz", x: 500, y: 460, r: 85, cekim: 6_500_000 },
      { ad: "Çekirdek", x: 405, y: 647, r: 42, cekim: 4_500_000, tur: { x: 500, y: 460, sure: 6, yon: -1 } },
    ],
  },
];
