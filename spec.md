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


## 5. Model gereksinimi (v2)

**Amaç:** Oyuncu bir karar ekranına girerken "bu kararda yanlış (B) seçme riski" tahmin edilir. Risk yüksekse uygulama oyuncuya yardım eder, düşükse hiçbir şey değiştirmez.

**Model:** Küçük lojistik regresyon (sklearn), ONNX olarak tarayıcıda çalışır.

**Girdiler (bu sırayla):** `seviye`, `karar_no`, `onceki_yanlis_sayisi`, `onceki_ortalama_sure_sn`, `onceki_ipucu_sayisi`

**Çıktı:** `yanlis_secti` sınıfı için olasılık (0 ile 1 arası).

**Davranış kuralı:** Olasılık 0.50 veya üstündeyse "yüksek risk" sayılır:
- "Deneyimliyim" oyuncusunda 60 sn geri sayım kalkar.
- Tutor oyuncu istemeden bir yönlendirme sorusu sorar.

**Eval metriği:** 5 katlı çapraz doğrulama doğruluğu. Katlar oturum kimliğine göre ayrılır, yani aynı oturumun satırları hem eğitimde hem testte olmaz.

**Kabul eşiği (altın standart, eğitimden önce yazıldı):**
- Çapraz doğrulama doğruluğu en az **0.65** olmalı.
- Ayrıca hep çoğunluk sınıfını tahmin eden basit tabanı en az **0.05** geçmeli.
- Eşiklerden biri sağlanmazsa `train.py` hata verip durur ve model yayınlanmaz.

**ONNX ve sklearn farkı:** En fazla 1e-4.

**Veri notu:** Veri küçük (en az 15 gerçek oturum, yaklaşık 45 satır). Sonuçlar kesin değil, dürüstçe ölçülüp model kartında sınırlarıyla yazılacak.

## 6. Yeni kabul örnekleri (v2)

6. **Yüksek risk:** Model olasılığı 0.50 veya üstündeyse "Deneyimliyim" oyuncusu geri sayım görmez ve tutor kendiliğinden bir soru sorar.
7. **Düşük risk:** Olasılık 0.50'nin altındaysa ekran v1 ile aynı davranır (yeni Cypress testi ve geçen haftaki 5 örnek bozulmaz).
8. **Model yüklenemezse:** Model dosyası inmezse uygulama v1 kurallarına döner ve oyun hata vermeden devam eder.