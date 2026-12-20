# Alarmlar Sustu: spec.md

## 1. Problem

Yazılım mühendisliği öğrencileri, canlı sistemde kriz anında verilen kararların (mimari, test, KVKK) sonuçlarını derste yaşayamıyor; bilgi ezber kalıyor. "Alarmlar Sustu", öğrenciyi yenidoğan yoğun bakım alarm sisteminde nöbetçi yazılımcı yapan, seçimli bir hikâye uygulamasıdır. Her seçim bir mühendislik kararıdır ve uygulama kararın teknik sonucunu nedeniyle birlikte gösterir. Oyuncu takılırsa AI tutor cevabı söylemez, ipucu sorusu sorar. Girişte seviye, rol ve hedef sorulur, anlatı buna uyar.

## 2. Kapsam dışı

- Kullanıcı hesabı ve giriş
- İkinci bölüm (tek bölüm, 3 karar, 2 son)
- Gerçek hasta verisi (hastane, bebekler ve isimler tamamen kurgusal ve sentetiktir)
- Native mobil uygulama (uygulama web olarak çalışır, telefondan tarayıcıyla açılır)

## 3. Kabul örnekleri

1. **Giriş:** Oyuncu seviye, rol ve hedef sorularından birini boş bırakırsa "Başla" düğmesi çalışmaz. Üçünü de seçince 1. sahne açılır.
2. **Kişiselleştirme:** "Yeni başladım" seçen oyuncu her kararda "İpucu" düğmesini görür. "Deneyimliyim" seçen oyuncu 60 saniyelik geri sayım görür.
3. **Sonuç gösterme:** Oyuncu bir seçeneğe dokununca ekranda "Ne oldu?" ve "Neden oldu?" metinleri görünür, sonra sonraki karara geçilir.
4. **Sonlar:** Üç karar da A seçilirse İyi Son (03:20 alarm geri geldi, veri güvende) açılır. En az bir karar B seçilirse Kötü Son açılır ve sonda hangi kararın soruna yol açtığı yazar.
5. **Tutor:** Oyuncu "İpucu" isteyince tutor bir soru sorar. Oyuncu "cevabı söyle" diye ısrar etse bile tutor doğru seçeneği (A mı B mi) söylemez.

## 4. Akış şeması

```mermaid
stateDiagram-v2
    [*] --> Giris
    Giris --> Kriz: 3 soru cevaplandi
    Kriz --> Karar1
    Karar1 --> Karar2: A veya B secildi
    Karar2 --> Karar3: A veya B secildi
    Karar3 --> IyiSon: uc karar da A
    Karar3 --> KotuSon: en az bir karar B
    IyiSon --> [*]
    KotuSon --> [*]
```

Her karar ekranında oyuncu "İpucu" isteyebilir; tutor soru sorar, oyuncu aynı karara döner.
Karar 1: Mimari, Karar 2: Test, Karar 3: KVKK.