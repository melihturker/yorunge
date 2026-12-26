// kayit.js — Hangi bölümün en az kaç atışta bitirildiğini tarayıcıda saklar.
//
// localStorage yalnızca YAZI saklayan küçük bir sözlüktür. Nesneyi JSON.stringify ile yazıya
// çevirir, okurken JSON.parse ile geri alırız (Python: json.dumps ve json.loads).

const ANAHTAR = "yorunge-ilerleme";

export class Kayit {
  // depo: normalde localStorage. Testler, gerçek ilerlemeni bozmamak için sahte bir depo verir.
  constructor(depo) {
    this.depo = depo;
    this.enIyiler = this.#oku(); // { "ilk-mektup": 1, ... }
  }

  enIyi(id) {
    return this.enIyiler[id] ?? null; // ?? : soldaki yoksa sağdakini kullan
  }

  // Bölüm bitince çağrılır. Eski sonuç daha iyiyse ona dokunmaz.
  bitti(id, atis) {
    this.enIyiler[id] = Math.min(atis, this.enIyi(id) ?? Infinity);
    try {
      this.depo.setItem(ANAHTAR, JSON.stringify(this.enIyiler));
    } catch {
      // Gizli sekmede kapalı olabilir: ilerleme sayfa kapanana kadar bellekte kalır.
    }
  }

  // Kayıt bozuksa ya da elle değiştirildiyse oyun çökmesin, geçerli olan kısmı kullansın.
  #oku() {
    const temiz = Object.create(null); // hazır özellikleri olmayan bomboş sözlük
    try {
      const veri = JSON.parse(this.depo.getItem(ANAHTAR)) ?? {};
      for (const [id, atis] of Object.entries(veri)) {
        if (Number.isInteger(atis) && atis > 0) temiz[id] = atis;
      }
    } catch {
      // okunamadı: boş ilerlemeyle başla
    }
    return temiz;
  }
}

// localStorage'a erişmek bile hata verebilir (çerezler tamamen kapalıysa).
export function tarayiciDeposu() {
  try {
    return window.localStorage;
  } catch {
    return null; // Kayit bunu da kaldırır: okuma ve yazma try içinde
  }
}
