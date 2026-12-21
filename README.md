# Alarmlar Sustu

Yazılım mühendisliği öğrencileri için seçimli hikâye uygulaması. Oyuncu, kurgusal Ada Hastanesi'nin yenidoğan yoğun bakımında nöbetçi yazılımcıdır. Alarm servisi sessizce durmuştur ve üç mühendislik kararı (mimari, test, KVKK) verilir. Her karardan sonra uygulama "Ne oldu?" ve "Neden oldu?" gösterir. AI tutor cevabı söylemez, düşündüren sorular sorar.

**v2 (bu sürüm):** küçük, göreve özel bir tablo modeli eklendi. Oyuncunun önceki kararlarındaki davranışına bakarak bir sonraki kararda "yanlış (B) seçme" riskini tahmin eder. Risk yüksekse uygulama davranışını değiştirir: "Deneyimliyim" seviyesinde 60 sn geri sayım kalkar ve eğitmen kendiliğinden bir soru sorar.

Not: Hastane, bebekler ve tüm veriler kurgusaldır. Gerçek hasta verisi yoktur.

## Bağlantılar

- GitHub: https://github.com/eceyologlu2003-bot/alarmlar-sustu
- Model (Hugging Face, commit sabitli): https://huggingface.co/eceyologlu/alarmlar-sustu-risk/tree/aaf7a364ee39eef8c0fcb7ca561538cb75e1ad34
- Çalışan uygulama (AI Studio): https://alarmlar-sustu.ai.studio
- Demo video (v2, 60-90 sn): https://drive.google.com/file/d/1RJpvcbY993iQREPvjXxnky5ZEgwW5VZk/view?usp=sharing
- Tasarım (Stitch): https://stitch.google.com/projects/608603315680857711
- v1 demo (Cypress koşusu): https://github.com/eceyologlu2003-bot/alarmlar-sustu/raw/main/cypress/videos/alarmlar.cy.js.mp4

## Kurulum (2 komut)

    npm install --legacy-peer-deps
    npm run dev

Uygulama `http://localhost:3000` adresinde açılır. Eğitmen için `GEMINI_API_KEY` gerekir (`.env.example`'a bak); model için anahtar gerekmez. `--legacy-peer-deps` gereklidir, çünkü düz `npm install` bir `esbuild` bağımlılık çakışmasıyla ERESOLVE hatası verir.

Model, kodda sabitlenmiş Hugging Face commit'inden (`src/data/modelAyar.tsx`) tarayıcıda `onnxruntime-web` ile çalışır. Model yüklenemezse uygulama v1 kurallarıyla çalışmaya devam eder.

## Modeli yeniden eğitmek (2 komut, isteğe bağlı)

    pip install -r requirements.txt
    python train.py

`train.py` sabit tohumla (13) eğitir, kalite eşiğini geçmezse artefakt üretmez. Çıktılar `model/` klasörüne yazılır (`model.onnx`, `config.json`, `model/README.md` model kartı).

## Veri: tamamı sentetik

`data/oturumlar.csv` içindeki **360 satırın (120 oturum × 3 karar) hepsi sentetiktir** (`kaynak` sütunu = `sentetik`). Gerçek oyuncu verisi **yoktur**. Bu yüzden modelin sonuçları gerçek öğrenci davranışı hakkında bir şey kanıtlamaz, yalnızca boru hattının (veri → eğitim → ONNX → yayın → uygulama → test) çalıştığını gösterir.

Üretici: `data/sentetik_uret.py`, tohum `SEED = 13`. Kural (her karar için "yanlış seçme" olasılığı):

    logit = taban[karar] (-0.2 / +0.3 / +0.6)
            + 0.9 * onceki_yanlis_sayisi
            + 0.8 * (onceki_ortalama_sure_sn < 5 ve karar_no > 1)
            - 0.6 * min(onceki_ipucu_sayisi, 2)
            - 0.3 * seviye

"Deneyimliyim" oyuncuların %8'i süreyi doldurur (B işlenir, 60 sn). Süreler log-normal, ipucu sayısı Poisson dağılımlıdır. Sütunlar ve girdi/çıktı ayrımı `data/SOZLUK.md` içindedir. Uygulama `?veri=1` ile açılırsa gerçek oturumlar `kaynak=gercek` olarak toplanabilir (Veri Toplama Modu); bu sürümde böyle satır eklenmedi.

## Model

- Algoritma: `StandardScaler` + `LogisticRegression` (scikit-learn), ONNX opset 17.
- Girdiler (sıra sözleşmedir): `seviye`, `karar_no`, `onceki_yanlis_sayisi`, `onceki_ortalama_sure_sn`, `onceki_ipucu_sayisi`. Çıktı: `probabilities` [n, 2], sınıf 1 = "yanlış (B) seçme". Şu anki kararın süresi ve ipucu sayısı girdi değildir (sızıntı).
- Değerlendirme: oturum bazlı 5-katlı `GroupKFold`. ROC-AUC = **0.648 ± 0.064**; doğruluk 0.622, çoğunluk sınıfı tabanı 0.636. Yani doğruluk tabandan iyi değildir. Model yalnızca sıralama (AUC) için kullanılır.
- Kabul eşiği (AUC ≥ 0.60) `spec.md` §7'de, ilk bakıştan sonra yazılan şeffaf bir revizyon olarak belgelendi. İlk eşik (doğruluk ≥ 0.65 ve tabandan +0.05) bu veriyle geçilemiyordu. Veri üretici eşiği geçecek şekilde ayarlanmadı.
- Risk eşiği (uygulama davranışı): 0.50.

## Dosyalar

- `spec.md`: problem, kapsam dışı, kabul örnekleri (1-8), model gereksinimi, revizyon notu
- `data/`: `oturumlar.csv`, `SOZLUK.md`, `sentetik_uret.py`
- `train.py`, `requirements.txt`, `model/`: eğitim, ONNX paketi, `config.json` sözleşmesi, model kartı
- `RELEASE.md`: yayın adımları, geri alma, Shadow/Canary/Progressive plan, ödünleşim matrisi
- `tests/parite.py`, `tests/parite.json`: Python referansı (Oracle) ve 5 referans girdi
- `cypress/e2e/`: `alarmlar.cy.js` (v1 regresyon), `model.cy.js` (parite + model davranışı)
- `SINAV_TASARIMI.md`: sınav tasarımı düşünce alıştırması
- `DESIGN.md`, `eval.md`, `src/`, `server.ts`: v1 dosyaları

## Testleri çalıştırma

    npx cypress run

İki dosya koşar, canlı uygulamaya karşı. `model.cy.js` şunları denetler: uygulamadaki ONNX çıktısı, Python referansından 1e-4'ten az farklı (5 girdi); yüksek riskte geri sayım kalkar; düşük riskte kalmaz; model yüklenemezse v1 kuralları. Son koşu: 15/15 geçti (7 regresyon + 8 yeni). Python tarafı: `python tests/parite.py --kontrol`.

## Yapmadığım 3 özellik

1. **Skor tablosu:** Amaç yarışmak değil kararların sonuçlarını anlamak, puan oyuncuyu doğru şıkkı tahmine iter.
2. **Birden fazla hastane senaryosu:** Tek senaryoda 3 kararı ve tutor'u iyi ölçmek, senaryo çoğaltmaktan daha değerli.
3. **Başka dilde oynama:** Hedef kitle Türkçe konuşan öğrenciler ve KVKK konusu Türkiye'ye özgü.

## Yapay zekâ araçları

- Claude: v2 boru hattının kodunu (veri üretici, `train.py`, ONNX paketi, `onnxruntime-web` bağlantısı, Cypress testleri) yazmada ve adım adım kurulumda kullandım.
- Google AI Studio (Gemini): v1 uygulamasını kurmak, barındırmak ve çalışma zamanında eğitmen sorularını üretmek için kullandım.
- Elle düzelttiklerim: kod yapıştırırken çıkan hatalar (fazladan `}` ve silinmiş `onChoose,` yüzünden sayfa açılmadı), AI Studio'nun dosya adlarına eklediği fazladan `.tsx` uzantıları, Cypress ayar dosyasının `.cjs` yapılması ve her adımın bilgisayarımda ve yayında kontrolü.
- Kendi kararlarım: tüm verinin sentetik olarak etiketlenmesi (gerçekmiş gibi göstermemek), değerlendirme eşiğinin açıkça belgelenen revizyonu, mimari seçimi (tarayıcıda çıkarım).
- Model ve veri, yapay zekâ yardımıyla üretildi; sonuçlar yalnızca bu sentetik veri için geçerlidir.

## Kaynaklar

Yayın ve izleme planındaki kaynaklar `RELEASE.md` sonunda listelidir (Sommerville; Amershi vd. 2019; Shankar vd. 2022; Mitchell vd. 2019; Breck vd. 2017).