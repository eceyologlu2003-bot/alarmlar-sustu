# RELEASE.md: Alarmlar Sustu risk modeli v2.0

## 1. v2.0'da ne değişti

- **v1.0** (geçen hafta): Uyum sabit kurallara dayanıyordu. "Yeni başladım" oyuncusu hep ipucu düğmesi, "Deneyimliyim" oyuncusu hep 60 sn geri sayım görüyordu.
- **v2.0** (bu hafta): Küçük bir lojistik regresyon modeli, oyuncunun o kararda yanlış (B) seçme riskini tahmin eder. Risk 0.50 veya üstündeyse "Deneyimliyim" oyuncusunda geri sayım kalkar ve tutor kendiliğinden bir soru sorar. Model yüklenemezse uygulama v1 kurallarına döner.

**Sabitlenmiş model sürümü:**

- Repo: https://huggingface.co/eceyologlu/alarmlar-sustu-risk
- Commit: `aaf7a364ee39eef8c0fcb7ca561538cb75e1ad34`
- Model: https://huggingface.co/eceyologlu/alarmlar-sustu-risk/resolve/aaf7a364ee39eef8c0fcb7ca561538cb75e1ad34/model.onnx
- Sözleşme: https://huggingface.co/eceyologlu/alarmlar-sustu-risk/resolve/aaf7a364ee39eef8c0fcb7ca561538cb75e1ad34/config.json

**Neden `main` değil de commit?** `main` dalı herkes için sessizce değişebilir. Commit'e sabit URL ise sonsuza dek aynı baytları verir. Böylece "dün çalışıyordu, bugün bozuldu" sorusunun cevabı bellidir ve test edilen model ile yayındaki model aynı dosyadır (Sommerville, Konfigürasyon Yönetimi; Shankar vd. 2022, Versioning).

## 2. Rollback (geri alma)

İki kademeli geri alma var:

1. **Hızlı (saniyeler):** Uygulamada model bayrağını kapat (`MODEL_ACIK = false`). Uygulama v1 kurallarına döner, oyun çalışmaya devam eder. Bu yol zaten kabul örneği 8'dir (model yüklenemezse v1).
2. **Model sürümü geri alma:** Uygulamadaki model adresini **bir önceki sabit commit'e** çevir. Her yeni sürüm yeni bir commit'tir. Eski commit silinmez, değişmez. İlk sürümde (v2.0) önceki model yoktur, geri dönülecek sürüm v1.0 kurallarıdır.

Geri alma tetikleyicileri: model yüklenme hatası %2'yi geçerse, gerçek oturumlarda ROC-AUC 0.60'ın altına düşerse, ya da oyunu bitirme oranı belirgin şekilde düşerse.

## 3. Yeni sürümü güvenle devreye alma (planımız)

Not: Uygulamanın kullanıcı sayısı ödev için çok küçük. Aşağıdakiler gerçek bir yaygın yayında yapacağımız adımların planıdır, ödevde tam ölçekte uygulanmamıştır.

**Shadow Deployment (Gölge Dağıtım).** Model tarayıcıda gerçek oturumlarda sessizce çalışır, olasılığı hesaplanır ama oyuncuya **hiçbir şey değişmez** (v1 kuralları karar verir). Veri toplama modunda tahmin ile gerçek sonucu (`yanlis_secti`) kıyaslarız. Gerçek veride AUC 0.60 veya üstüyse sonraki aşamaya geçilir.

**Canary Deployment (Kanarya).** Oturum kimliğinden türetilen rastgele bir sayıyla (kimlikten %100'e göre mod alma) oturumların **%5'i** model davranışını görür, kalanı v1'de kalır. İzlenen: model yüklenme hatası, oyun tamamlama oranı, "Deneyimliyim" oyuncularında süre doldu oranı.

**Progressive Rollout (Aşamalı Geçiş).** Canary temizse %25, sonra %50, sonra %100. Her aşamada en az bir gün (ya da en az 30 oturum) beklenir. Bir aşamada tetikleyici görülürse Bölüm 2'deki geri alma uygulanır.

## 4. Mimari dağıtım kararı ve ödünleşim (trade-off) matrisi

Üç seçenek değerlendirildi. Hepsi aynı `model.onnx` + `config.json` sözleşmesini kullanabilir.

| Soru | Tarayıcı (`onnxruntime-web`) | Cihaz içi mobil (React Native / Expo) | Kendi sunucu (Render.com, Rails / FastAPI) |
|---|---|---|---|
| **1. İnternet zorunlu mu, gecikme?** | Model ilk açılışta bir kez iner (küçük, ~0.5 KB), sonra tahmin yerelde ve anlık. İlk indirmede kısa gecikme var. | Model uygulamaya gömülüdür, internetsiz çalışır, gecikme yok. | Her tahminde ağ gidiş-dönüşü var. Ücretsiz katmanda uyuyan sunucu ilk istekte saniyeler sürebilir. |
| **2. Veri cihazdan çıkar mı?** | Hayır. Oyuncunun girdileri tarayıcıdan çıkmaz (KVKK açısından en iyisi). | Hayır. | Evet. Girdiler sunucuya gider, kayıt ve KVKK yükü oluşur. |
| **3. Model gizli kalır mı?** | Hayır. Model istemciye iner, isteyen alır (public). | Hayır. Uygulama paketinden çıkarılabilir. | Evet, dosya sunucuda kalır. Yine de çok sayıda istek-yanıtla davranışı tersine mühendislik (REA) riski vardır. |

**Karar: Tarayıcıda çalıştırma (`onnxruntime-web`).**

- Uygulamamız zaten bir web uygulaması ve native mobil kapsam dışı.
- Girdiler oyuncunun kararlarından ve sürelerinden oluşuyor. Bunların cihazdan çıkmaması KVKK için en güvenli seçim.
- Model küçük ve değeri düşük, gizli kalması gerekmiyor. Gizlilik bu ödevde belirleyici değil.
- Sunucu seçeneği ek bakım, ek gecikme ve veri taşıma yükü getirirdi. Bunu bonus olarak (Rails / FastAPI) ayrıca yapmadık.

**Ödünleşimin bedeli:** Model herkese açık olduğundan, birisi modeli indirip nasıl çalıştığını inceleyebilir. Bu sentetik, düşük riskli bir model için kabul ettiğimiz bir bedeldir. Gerçek oyuncu verisiyle eğitilmiş hassas bir model olsaydı sunucu tarafı yeniden değerlendirilirdi.

## 5. Yeni sürümü yayınlama adımları (özet)

1. `python train.py` (eval kapısı geçilmezse artefakt yazılmaz).
2. `model/` içindeki üç dosyayı Hugging Face reposuna yükle, yeni commit kimliğini al.
3. Uygulamadaki sabit commit adresini yeni commit ile güncelle.
4. Shadow, Canary, Progressive Rollout sırasıyla ilerle (Bölüm 3).

## Kaynaklar

- Sommerville, *Software Engineering* (10. baskı): yazılım testi (V&V) ve konfigürasyon yönetimi bölümleri.
- Amershi vd. (2019), *Software Engineering for Machine Learning: A Case Study*: makine öğrenmesi yaşam döngüsünün döngüsel yapısı.
- Shankar vd. (2022), *Operationalizing Machine Learning: An Interview Study*: üretimde Velocity, Validation, Versioning sorunları.
- Mitchell vd. (2019), *Model Cards for Model Reporting*: `model/README.md` model kartı.
- Breck vd. (2017), *The ML Test Score*: üretime hazırlık için test ve izleme kontrol listesi.