# Model kartı: Alarmlar Sustu risk modeli (v2)

## Amaç
Oyuncu bir karar ekranına girerken, o kararda **yanlış (B) seçme riskini** tahmin eder.
Risk 0.5 veya üstündeyse uygulama davranışını değiştirir
("Deneyimliyim" oyuncusunda 60 sn geri sayım kalkar, tutor kendiliğinden bir soru sorar).

## Girdiler (bu sırayla) ve çıktı
`seviye`, `karar_no`, `onceki_yanlis_sayisi`, `onceki_ortalama_sure_sn`, `onceki_ipucu_sayisi`.
Çıktı: `probabilities` `[n, 2]`; indeks 1 = yanlış seçme olasılığı.
Sözleşme: `config.json` (özellik sırası ve sınıf etiketleri).

## Veri
`data/oturumlar.csv`: 360 satır, 120 oturum. Kaynak dağılımı (satır): {'sentetik': 360}.
**Tüm veri sentetiktir** (kural ve tohum: `data/sentetik_uret.py`, tohum 13). Gerçek oyuncu davranışı değildir.
Kişisel veri yoktur (KVKK): oturum kimliği rastgele üretilir.

## Metrikler (5 katlı çapraz doğrulama, katlar oturuma göre ayrıldı)
| Metrik | Değer |
|---|---|
| ROC-AUC (ortalama) | 0.6483 (std 0.0636) |
| Doğruluk (ortalama) | 0.6222 |
| Taban doğruluk (hep çoğunluk sınıfı) | 0.6361 |
| Kabul eşiği | roc_auc >= 0.6 |
| ONNX - sklearn maks fark | 6.8e-08 |

## Sınırlar
- Sonuçlar **sentetik** veride ölçüldü: model, bizim varsaydığımız üretici kuralını ne kadar öğrendiğini gösterir. Gerçek oyuncu davranışı için kanıt değildir.
- Veri küçük (360 satır). Sınıflar dengesiz, bu yüzden doğruluk yerine AUC kabul ölçütüdür.
- Doğruluk (0.6222), hep çoğunluk sınıfını tahmin eden tabanın (0.6361) **altında veya eşit**. Bu model sınıf tahmini için değil, yalnızca risk sıralaması (AUC) için kullanılmalıdır.

## Kullanılmaması gereken durumlar
- Gerçek bir öğrencinin notlandırılması, elenmesi veya değerlendirilmesi için.
- Gerçek hasta veya sağlık kararları için (senaryo kurgusaldır).
- Kişi bazlı profil çıkarmak için (oturum kimliği rastgeledir, saklanmaz).
