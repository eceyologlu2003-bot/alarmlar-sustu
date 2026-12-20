# Veri Sözlüğü: data/oturumlar.csv

Her satır bir **karar** (bir oturumda 3 satır). Dosya UTF-8, ayırıcı virgül.

| Sütun | Anlamı | Birim / değerler |
|---|---|---|
| `oturum_id` | Oyun başında rastgele üretilen 8 karakterlik kimlik. Kişiyi tanımlamaz. | örn. `k3f9a2x1` |
| `kaynak` | Verinin nereden geldiği | `gercek` veya `sentetik` |
| `seviye` | Girişte seçilen seviye | 0 = Yeni başladım, 1 = Deneyimliyim |
| `karar_no` | Kaçıncı karar | 1 = Mimari, 2 = Test, 3 = KVKK |
| `onceki_yanlis_sayisi` | Bu karardan önce kaç kez B seçildi | 0 ile 2 arası tam sayı |
| `onceki_ortalama_sure_sn` | Önceki kararlarda seçim için harcanan ortalama süre. İlk kararda 0. | saniye, 1 ondalık |
| `onceki_ipucu_sayisi` | Bu karardan önce kaç kez "İpucu" istendi. İlk kararda 0. | tam sayı |
| `karar_suresi_sn` | Bu kararda seçim yapana kadar geçen süre | saniye, 1 ondalık |
| `ipucu_sayisi` | Bu kararda kaç kez ipucu istendi | tam sayı |
| `sure_doldu` | 60 sn dolup B otomatik seçildi mi | 0 = hayır, 1 = evet |
| `yanlis_secti` | **Hedef (etiket).** Bu kararda B seçildi mi (süre dolması dahil) | 0 = A seçildi, 1 = B seçildi |

## Model girdileri ve hedef

- **Girdiler (modelin gördüğü 5 sütun):** `seviye`, `karar_no`, `onceki_yanlis_sayisi`, `onceki_ortalama_sure_sn`, `onceki_ipucu_sayisi`
- **Hedef:** `yanlis_secti`
- `karar_suresi_sn`, `ipucu_sayisi` ve `sure_doldu` **girdi değildir**. Bunlar karardan sonra bilinir. Modele verirsek cevabı önceden görmüş oluruz (veri sızıntısı).

## KVKK ve gizlilik

Ad, e-posta, cihaz kimliği, konum gibi hiçbir kişisel bilgi toplanmaz. Oturum kimliği rastgele üretilir ve bir kişiye bağlanamaz. Senaryodaki hastane, bebekler ve olaylar tamamen kurgusaldır.