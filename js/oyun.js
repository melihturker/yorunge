// oyun.js — Parçaları birleştirir: sürükleyerek nişan, klavye, oyun döngüsü, ekranlar ve ilerleme.

import { BOLUMLER } from "./bolumler.js";
import { Cizer } from "./cizim.js";
import { Kayit, tarayiciDeposu } from "./kayit.js";
import { ADIM, GUC_ALTI, GUC_USTU, Oyun, hepsiAlindi, nisanYap, uzunluk, yildiz } from "./mantik.js";

const sec = (secici) => document.querySelector(secici);
const tuval = sec("#tuval");

const kayit = new Kayit(tarayiciDeposu());
const cizer = new Cizer(tuval);

let acik = null;     // oynanan bölüm; seçim ekranındayken null
let oyun = null;     // o bölümün o anki hali (mantik.js'teki Oyun)
let cekis = null;    // sürükleme sürerken { id, x, y, nisan }; yoksa null
let klavye = null;   // klavyeyle nişan alırken { aci, guc }; yoksa null

// Şu an ekranda gösterilecek nişan.
const nisan = () => cekis?.nisan ?? (klavye && klavyeNisani());

// ---------- Oyun döngüsü ----------

// Ekran saniyede 60 da yenilense 144 de, fizik hep 1/120 saniyelik adımlarla ilerler. Geçen süreyi
// bir kumbaraya atıyoruz, içinden kaç tam adım çıkıyorsa o kadar adım atıyoruz; artan süre kalıyor.
// (Mağara Uçuşu'nda delta time doğrudan fiziğe giriyordu: orada yol, ekranın hızına göre azıcık değişirdi.)
let kumbara = 0;
let sonZaman = null;
let cizimBekliyor = false;

// Uçuş yokken döngü durur; yalnızca bir şey değişince tek kare çizeriz. Telefonun pili boşa gitmez.
function cizdir() {
  if (cizimBekliyor) return; // bu kare için zaten istendi
  cizimBekliyor = true;
  requestAnimationFrame((simdi) => {
    cizimBekliyor = false;
    if (!acik) return;
    if (oyun.ucus) {
      // En çok 0,1 saniye: başka sekmeden dönünce sonda bir anda yolun sonuna sıçramasın.
      kumbara += sonZaman === null ? 0 : Math.min((simdi - sonZaman) / 1000, 0.1);
      sonZaman = simdi;
      const alinmisti = oyun.ucus.alinan.size;
      while (kumbara >= ADIM && oyun.ucus) {
        oyun.adim();
        kumbara -= ADIM;
      }
      if (!oyun.ucus) atisBitti();
      else if (oyun.ucus.alinan.size > alinmisti) guncelle(); // yazıdaki mektup sayısı değişti
    }
    cizer.ciz(oyun, nisan());
    if (oyun.ucus) cizdir();
  });
}

function firlat(secilen) {
  if (!oyun.firlat(secilen)) return;
  kumbara = 0;
  sonZaman = null;
  klavye = null;
  guncelle();
}

function atisBitti() {
  if (oyun.kazandi) kayit.bitti(acik.id, oyun.atis, mektupVar() && hepsiAlindi(oyun.sonUcus));
  guncelle();
  if (oyun.kazandi) sec("#sonraki").focus({ preventScroll: true });
}

// ---------- Seçim ekranı ----------

function secimEkrani() {
  acik = null;
  oyun = null;
  document.title = "Yörünge";
  const ogeler = BOLUMLER.map(({ id, ad, mektuplar }, i) => {
    const enIyi = kayit.enIyi(id);
    let sonuc = enIyi === null ? "Henüz varılmadı" : `${enIyi}. atışta varıldı`;
    if (enIyi !== null && mektuplar) sonuc += kayit.mektuplular.has(id) ? " · mektuplar tamam" : " · mektuplar eksik";
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.append(
      yaziOgesi("sira", i + 1),
      yaziOgesi("ad", ad),
      yaziOgesi("sonuc", sonuc),
      yildizOgesi(enIyi === null ? 0 : yildiz(enIyi)),
    );
    dugme.addEventListener("click", () => { location.hash = id; });
    const oge = document.createElement("li");
    oge.append(dugme);
    return oge;
  });
  sec("#bolumler").replaceChildren(...ogeler);
}

function yaziOgesi(sinif, yazi) {
  const oge = document.createElement("span");
  oge.className = sinif;
  oge.textContent = yazi;
  return oge;
}

const yildizYazisi = (n) => "★".repeat(n) + "☆".repeat(3 - n);

function yildizOgesi(n) {
  const oge = yaziOgesi("yildiz", yildizYazisi(n));
  oge.setAttribute("role", "img");
  oge.setAttribute("aria-label", `3 yıldızdan ${n}`);
  return oge;
}

// ---------- Oyun ekranı ----------

function bolumuAc(bolum) {
  acik = bolum;
  oyun = new Oyun(bolum);
  cekis = null;
  klavye = null;
  document.title = `${bolum.ad} · Yörünge`;
  sec("#bolum-adi").textContent = bolum.ad;
  cizer.bolumKur(bolum);
  guncelle();
  tuval.focus({ preventScroll: true });
}

// Yazıları ve düğmeleri oyunun durumuna uydurur. Her değişiklikten sonra çağrılır.
function guncelle() {
  const { atis, ucus, kazandi } = oyun;
  sec("#atis").textContent = `Atış: ${atis}`;
  sec("#durum").textContent = durumYazisi();
  sec("#ipucu").textContent = kazandi ? bitisIpucu() : acik.ipucu;
  sec("#kes").disabled = !ucus;
  sec("#sifirla").disabled = atis === 0;
  sec("#oyun-dugmeleri").hidden = kazandi;
  sec("#bitis-dugmeleri").hidden = !kazandi;
  sec("#sonraki").textContent = sonrakiBolum() ? "Sonraki bölüm" : "Bölümlere dön";
  cizdir();
}

const mektupVar = () => Boolean(acik.mektuplar);

// Mektubu olmayan bölümde boş yazı döner.
function mektupYazisi({ mektuplar, alinan }) {
  return mektuplar.length ? ` Mektup: ${alinan.size}/${mektuplar.length}.` : "";
}

function bitisIpucu() {
  if (!mektupVar()) return "";
  if (hepsiAlindi(oyun.sonUcus)) return "Bütün mektuplar yerine ulaştı.";
  return "Bütün mektupları aynı atışta toplayan bir yol da var.";
}

function durumYazisi() {
  const simdiki = nisan();
  if (simdiki) {
    const onceki = oyun.sonNisan ? ` (önceki: ${nisanYazisi(oyun.sonNisan)})` : "";
    return nisanYazisi(simdiki) + onceki;
  }
  if (cekis) return "Biraz daha çek ya da vazgeçmek için bırak.";
  if (oyun.ucus) return `Sonda yolda…${mektupYazisi(oyun.ucus)}`;
  if (oyun.kazandi) return `Rasathaneye vardın! ${oyun.atis}. atış ${yildizYazisi(yildiz(oyun.atis))}${mektupYazisi(oyun.sonUcus)}`;
  if (oyun.sonUcus) return sonucYazisi(oyun.sonUcus);
  if (mektupVar()) return `Nişan al ve fırlat. Yol üstünde ${acik.mektuplar.length} mektup var.`;
  return "Nişan al ve fırlat.";
}

function sonucYazisi({ durum, carpilan, enYakin }) {
  const uzak = Math.max(1, Math.round(enYakin - acik.hedef.r));
  const kacirma = `Hedefe en çok ${uzak} birim yaklaştın.`;
  if (carpilan === acik.ev) return "Sonda eve geri düştü. Biraz daha güçlü çek.";
  if (durum === "carpti") return `Sonda ${carpilan.ad} gezegenine çarptı. ${kacirma}`;
  if (durum === "kayboldu") return `Sonda gökyüzünde kayboldu. ${kacirma}`;
  if (durum === "sure") return `Sondanın pili bitti. ${kacirma}`;
  return `Atış yarıda kesildi. ${kacirma}`;
}

// Açı okuldaki gibi: 0° sağ, 90° yukarı. Ekranda y aşağı arttığı için -y yazıyoruz.
// atan2 yalnızca YAZI için; fizik tam sayılı nişanı kullanır.
function nisanYazisi({ x, y }) {
  const derece = Math.round((Math.atan2(-y, x) * 180) / Math.PI);
  return `güç ${Math.round(uzunluk(x, y))}, açı ${(derece + 360) % 360}°`;
}

const sonrakiBolum = () => BOLUMLER[BOLUMLER.indexOf(acik) + 1];

function sifirla() {
  oyun.sifirla();
  cekis = null;
  klavye = null;
  guncelle();
  tuval.focus({ preventScroll: true });
}

function kes() {
  oyun.vazgec();
  guncelle();
  tuval.focus({ preventScroll: true });
}

// ---------- Ekranlar arası geçiş ----------

// Hangi ekranda olduğumuzu adresin # sonrasında tutuyoruz: .../yorunge/#ilk-mektup
// Böylece telefonun geri tuşu oyundan çıkmak yerine bölüm listesine döner.
function adreseGoreAc() {
  const bolum = BOLUMLER.find((b) => b.id === location.hash.slice(1));
  sec("#secim").hidden = Boolean(bolum);
  sec("#oyun").hidden = !bolum;
  if (bolum) bolumuAc(bolum);
  else secimEkrani();
}

const secimeDon = () => { location.hash = ""; };
window.addEventListener("hashchange", adreseGoreAc);

// ---------- Sürükleyerek nişan ----------
//
// Sapan gibi: geriye çekersin, sonda öne gider. Sürüklemeye tuvalin HERHANGİ bir yerinden
// başlanabilir; önemli olan başlangıç ile parmak arasındaki fark. Böylece parmak sondayı örtmez.
//
// "pointer" olayları fareyi, parmağı ve kalemi tek kodla karşılar.

// Tam güç için kaç piksel çekmeli? Küçük ekranda biraz daha az.
const tamCekis = () => Math.min(170, 0.42 * Math.min(cizer.en, cizer.boy));

tuval.addEventListener("pointerdown", (olay) => {
  if (cekis || oyun.ucus || oyun.kazandi || olay.button !== 0) return; // ikinci parmak karışmasın
  tuval.setPointerCapture(olay.pointerId); // parmak tuvalin dışına kaysa da olaylar bize gelsin
  klavye = null;
  cekis = { id: olay.pointerId, x: olay.clientX, y: olay.clientY, nisan: null };
  guncelle();
});

tuval.addEventListener("pointermove", (olay) => {
  if (cekis?.id !== olay.pointerId) return;
  const carpan = GUC_USTU / tamCekis();
  // Başlangıç - şimdiki yer: ters yön, çünkü geriye çekiyoruz.
  cekis.nisan = nisanYap((cekis.x - olay.clientX) * carpan, (cekis.y - olay.clientY) * carpan);
  guncelle();
});

tuval.addEventListener("pointerup", (olay) => {
  if (cekis?.id !== olay.pointerId) return;
  const secilen = cekis.nisan;
  cekis = null;
  firlat(secilen); // null ise (kısa çekiş) atış yapılmaz
  guncelle();
});

function nisandanVazgec() {
  if (!cekis && !klavye) return false;
  cekis = null;
  klavye = null;
  guncelle();
  return true;
}

// Telefon araya girerse (arama, sistem hareketi) atış yapma.
tuval.addEventListener("pointercancel", nisandanVazgec);

// ---------- Klavye ----------

function klavyeNisani() {
  const aci = (klavye.aci * Math.PI) / 180;
  // Burada sin/cos kullanmak zararsız: sonuç tam sayıya yuvarlanıp öyle fırlatılıyor.
  return nisanYap(Math.round(Math.cos(aci) * klavye.guc), Math.round(-Math.sin(aci) * klavye.guc));
}

function klavyeBasla() {
  const { x, y } = oyun.sonNisan ?? { x: 50, y: 0 };
  klavye = {
    aci: Math.round((Math.atan2(-y, x) * 180) / Math.PI),
    guc: Math.round(uzunluk(x, y)),
  };
}

const OKLAR = {
  arrowleft: { aci: 1, guc: 0 },
  arrowright: { aci: -1, guc: 0 },
  arrowup: { aci: 0, guc: 1 },
  arrowdown: { aci: 0, guc: -1 },
};

tuval.addEventListener("keydown", (olay) => {
  if (olay.ctrlKey || olay.metaKey || olay.altKey || cekis || oyun.ucus || oyun.kazandi) return;
  const ok = OKLAR[olay.key.toLowerCase()];
  if (ok) {
    olay.preventDefault(); // sayfa kaymasın
    if (!klavye) klavyeBasla(); // ilk basış yalnızca nişanı gösterir
    else {
      const kat = olay.shiftKey ? 10 : 1;
      klavye.aci = (klavye.aci + ok.aci * kat + 360) % 360;
      klavye.guc = Math.min(GUC_USTU, Math.max(GUC_ALTI + 1, klavye.guc + ok.guc * kat));
    }
    guncelle();
  } else if ((olay.key === "Enter" || olay.key === " ") && klavye && !olay.repeat) {
    olay.preventDefault();
    firlat(klavyeNisani());
  }
});

document.addEventListener("keydown", (olay) => {
  // Fırlatan Enter basılı kalırsa, yeni seçilen "Sonraki bölüm" düğmesine basmış sayılmasın.
  if (olay.repeat && olay.key === "Enter") olay.preventDefault();
  if (!acik || olay.ctrlKey || olay.metaKey || olay.altKey) return;
  const tus = olay.key.toLowerCase();
  if (tus === "r") sifirla();
  else if (tus === "k" && oyun.ucus) kes();
  else if (tus === "escape" && !nisandanVazgec()) secimeDon();
});

// ---------- Düğmeler ----------

sec("#geri-don").addEventListener("click", secimeDon);
sec("#kes").addEventListener("click", kes);
sec("#sifirla").addEventListener("click", sifirla);
sec("#tekrar").addEventListener("click", sifirla);
sec("#sonraki").addEventListener("click", () => { location.hash = sonrakiBolum()?.id ?? ""; });

// Pencere boyutu değişince ya da telefon yan çevrilince çizimi yeniden sığdır.
new ResizeObserver(() => {
  if (!acik) return;
  cizer.boyutlandir();
  cizdir();
}).observe(sec("#gokyuzu"));

adreseGoreAc();
