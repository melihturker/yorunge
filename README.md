# Yörünge

Eski bir gök atlasının sayfalarında geçen fizik oyunu: küçük bir sondayı fırlat, yolunu gezegenlerin
çekimine büktür, rasathaneye ulaş.

Kütüphane ve derleme adımı yok: yalnızca HTML, CSS, JavaScript ve Canvas.

**Oyna:** <https://melihturker.github.io/yorunge/>

## Nasıl oynanır?

- **Bas, geriye çek, bırak.** Sapan gibi: sonda çektiğin yönün tersine gider, ne kadar çekersen o kadar hızlı kalkar.
  Gökyüzünün herhangi bir yerinden başlayabilirsin. Vazgeçmek için başladığın yere dönüp bırak.
- Noktalı çizgi yolun yalnızca başını gösterir. Gerisini önceki atışlarının izine bakarak sen bulursun.
- Gezegenlerin çevresindeki noktalı halkalar çekimlerini gösterir: halkası geniş olan daha ağırdır.
- Kesik çizgili bir yolun üstünde duran gezegenler hareketlidir. Sonda kalkınca dönmeye başlarlar; yoldaki oklar
  birer saniye arayla nerede olacaklarını gösterir. Iskalarsan kırmızı kesik çember, atış bittiğinde gezegenin nerede olduğunu gösterir.
- Zarflar isteğe bağlı ek bulmacadır. Bir bölümün bütün mektuplarını **aynı atışta** toplayıp rasathaneye varırsan
  bölüm listesinde "mektuplar tamam" yazar. Iskalarsan yerlerine dönerler. Bölümü bitirmek ve yıldız almak için gerekmezler.
- Gezegene çarpmak, haritadan çok uzaklaşmak ve 14 saniyenin dolması atışı bitirir. Atış hakkın sınırsız.
- 1. atışta varırsan ★★★, 2. ya da 3. atışta ★★, sonrasında ★. En iyi sonucun tarayıcında saklanır.

| Klavye | Görevi |
| --- | --- |
| Sol, sağ ok | Açıyı 1° değiştir |
| Yukarı, aşağı ok | Gücü 1 değiştir |
| Shift + ok | 10'ar 10'ar değiştir |
| Enter ya da boşluk | Fırlat |
| K | Uçan atışı kes (atış sayılır) |
| R | Bölüme baştan başla |
| Esc | Nişandan vazgeç; nişan yoksa bölüm listesine dön |

## Bilgisayarında çalıştırma

JavaScript modülleri dosyaya çift tıklayınca açılmaz, küçük bir yerel sunucu gerekir.
Python yüklüyse proje klasöründe:

```powershell
py -m http.server 8000
```

Sonra tarayıcıda <http://localhost:8000> adresini aç.

## Dosyalar

| Dosya | Görevi |
| --- | --- |
| `js/mantik.js` | Fizik ve kurallar: vektörler, yerçekimi, uçuş, çarpma. Ekranı bilmez |
| `js/bolumler.js` | Bölümler: yalnızca veri |
| `js/cozucu.js` | Bir bölümdeki bütün atışları dener |
| `js/cizim.js` | Canvas çizimi |
| `js/oyun.js` | Sürükleme, klavye, oyun döngüsü, ekranlar |
| `js/kayit.js` | İlerlemeyi tarayıcıda saklama |
| `js/testler.js`, `test.html` | Tarayıcıda çalışan testler |

## Fizik nasıl çalışıyor?

Newton'un yerçekimi: ivme = çekim / uzaklık². İvme sürekli değiştiği için yol küçük adımlarla hesaplanır.
Üç yöntem aynı elips yörüngede, oyunun kullandığı 1/120 saniyelik adımla yarıştırıldı:

| Yöntem | 20 turda en büyük enerji sapması | 1 tur sonra başlangıca uzaklık |
| --- | --- | --- |
| Euler | %69,3 | 95,85 birim |
| Yarı-örtük Euler | %0,826 | 0,04 birim |
| **Hız Verlet** (oyundaki) | **%0,009** | 0,04 birim |

- **Euler** her turda enerji ekler, yörünge dışarı doğru açılır.
- **Yarı-örtük Euler** yalnızca iki satırın sırasını değiştirir ve enerji artık birikerek bozulmaz. Tam bir turun
  sonunda Verlet kadar iyi görünür, çünkü tur içindeki hataları birbirini götürür; ama tur boyunca enerjisi daha çok dalgalanır.
- **Verlet** aynı hesap miktarıyla enerjiyi çok daha iyi korur. Adımı yarıya indirince hatası dörtte bire iner.

**Aynı atış, aynı yol.** Fizik, ekranın hızından bağımsız olarak hep 1/120 saniyelik adımlarla ilerler. Nişan tam
sayılı bir oktur ve hesapta yalnızca her cihazda aynı sonucu veren işlemler (dört işlem ve karekök) kullanılır.
Nişan çizgisi, uçuş ve çözücü aynı kodu çalıştırır.

**Hareketli gezegenler.** Sonda kalkınca harekete geçerler, bu yüzden aynı nişan her zaman aynı yolu verir. Her adımda
sabit bir açıyla döndürülürler; açının kosinüsü ve sinüsü de `Math.cos` ile değil dört işlemle bulunur. Çarpma, sondanın
gezegene *göre* hareketine bakılarak denetlenir: gezegen sondaya doğru gelirken de arada adım kaçmaz.

**Mektuplar.** Sondanın yolunu etkilemezler; yalnızca her adımda üzerlerinden geçilip geçilmediğine bakılır.

**Hesap patlamasın.** Çekim formülündeki uzaklığın bir alt sınırı var; çarpma da yalnızca adımın sonunda değil,
adım boyunca denetlenir. Böylece hızlı sonda gezegenin içinden atlayamaz.

## Testler

Sunucu çalışırken <http://localhost:8000/test.html> adresini aç. Testler tarayıcıda çalışır, Node.js gerekmez.

Çözücü her bölümde olası yaklaşık 31 bin atışın hepsini dener ve iki şey ölçer: kaçının isabet ettiğini ve **payı**,
yani nişanın her yöne kaç birim kayıp hâlâ isabet edebildiğini. Payı 2'nin altında kalan bölüm testten geçmez.
Hareketli bölümlerde bir şart daha var: gezegenler dursaydı bulunan atış tutmamalı, yoksa hareket yalnızca süs olur.
Mektuplu bölümlerde de payın mektuplarla birlikte en az 1 olması ve en kolay atışın mektupları kendiliğinden toplamaması aranır.

## Yeni bölüm eklemek

`js/bolumler.js` dosyasına bir blok ekle, sonra `test.html` sayfasını aç. Testler bölümün çözülüp çözülmediğini,
payını ve çalışan bir örnek nişanı yazar. Bir gezegeni hareketlendirmek için ona `tur` ekle:

```js
{ ad: "Çekirdek", x: 405, y: 647, r: 42, cekim: 4_500_000, tur: { x: 500, y: 460, sure: 6, yon: -1 } }
```

`tur` içindeki `x` ve `y` dönüşün merkezi, `sure` bir turun saniyesi, `yon` ise 1 (saat yönü) ya da -1'dir.

Mektup koymak için bölüme `mektuplar: [{ x: 375, y: 355 }, { x: 510, y: 310 }]` gibi bir satır ekle.
