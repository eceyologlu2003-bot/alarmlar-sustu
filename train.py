"""Alarmlar Sustu v2: tekrarlanabilir eğitim ve eval kapısı.

Tek komut:  python train.py

Ne yapar:
  1. data/oturumlar.csv dosyasını okur.
  2. 5 katlı çapraz doğrulama yapar (katlar oturum kimliğine göre ayrılır).
  3. Eval kapısı: ROC-AUC, spec.md Bölüm 7'deki eşiğin (0.60) altındaysa
     hata verip DURUR. Hiçbir artefakt yazılmaz.
  4. Kapıyı geçerse modeli tüm veriyle eğitir, model/ klasörüne yazar:
     model.onnx, config.json (sözleşme), README.md (model kartı).
  5. ONNX çıktısı sklearn ile 1e-4'ten fazla ayrışırsa yine durur.
Sabit tohum: 13. Aynı veriyle her ortamda aynı metrikleri üretmelidir.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import pandas as pd
import sklearn
from skl2onnx import to_onnx
from skl2onnx.common.data_types import FloatTensorType
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold, cross_validate
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

SEED = 13
BURASI = Path(__file__).parent
VERI = BURASI / "data" / "oturumlar.csv"
MODEL_DIR = BURASI / "model"

# --- spec.md Bölüm 7 (eğitimden ÖNCE yazılmış kabul eşiği) -------------------
KABUL_METRIGI = "roc_auc"
KABUL_ESIGI = 0.60
# --- uygulamanın davranış kuralı (spec.md Bölüm 5) ---------------------------
RISK_ESIGI = 0.50

OZELLIKLER = [
    "seviye",
    "karar_no",
    "onceki_yanlis_sayisi",
    "onceki_ortalama_sure_sn",
    "onceki_ipucu_sayisi",
]
HEDEF = "yanlis_secti"
SINIFLAR = {"0": "doğru seçim (A)", "1": "yanlış seçim (B)"}
# Parite testi ve web arayüzü için sabit referans girdi
ORNEK = {
    "seviye": 0,
    "karar_no": 2,
    "onceki_yanlis_sayisi": 1,
    "onceki_ortalama_sure_sn": 12.5,
    "onceki_ipucu_sayisi": 1,
}


def yeni_model():
    return Pipeline([
        ("scaler", StandardScaler()),
        ("lr", LogisticRegression(random_state=SEED)),
    ])


def onnx_aktar(model, X):
    """model.onnx üretir ve sklearn ile farkı ölçer (en fazla 1e-4)."""
    onx = to_onnx(
        model,
        initial_types=[("input", FloatTensorType([None, X.shape[1]]))],
        options={id(model): {"zipmap": False}},
        target_opset=17,
    )
    yol = MODEL_DIR / "model.onnx"
    yol.write_bytes(onx.SerializeToString())
    oturum = ort.InferenceSession(str(yol))
    p_onnx = oturum.run(["probabilities"], {"input": X.to_numpy(np.float32)})[0]
    fark = float(np.abs(p_onnx - model.predict_proba(X)).max())
    if fark > 1e-4:
        yol.unlink()
        sys.exit(f"HATA: ONNX çıktısı sklearn'den sapıyor (maks fark {fark:.2e} > 1e-4).")
    return fark


def model_karti(config):
    m = config["metrics"]
    v = config["data"]
    gercek = v["sources"].get("gercek", 0)
    if gercek == 0:
        kaynak_notu = ("**Tüm veri sentetiktir** (kural ve tohum: `data/sentetik_uret.py`, tohum 13). "
                       "Gerçek oyuncu davranışı değildir.")
        sinir_notu = ("Sonuçlar **sentetik** veride ölçüldü: model, bizim varsaydığımız üretici kuralını "
                      "ne kadar öğrendiğini gösterir. Gerçek oyuncu davranışı için kanıt değildir.")
    else:
        kaynak_notu = (f"{gercek} satır gerçek oturumlardan, kalanı sentetiktir (`kaynak` sütunu). "
                       "Sentetik kısmın kuralı ve tohumu `data/sentetik_uret.py` içindedir.")
        sinir_notu = ("Sentetik kısımdaki sonuçlar bizim varsaydığımız kuralı yansıtır. "
                      "Gerçek oturum sayısı azdır, sonuçlar genellenemez.")
    if m["accuracy_mean"] <= m["baseline_accuracy"]:
        dogruluk_notu = (f"Doğruluk ({m['accuracy_mean']}), hep çoğunluk sınıfını tahmin eden tabanın "
                         f"({m['baseline_accuracy']}) **altında veya eşit**. Bu model sınıf tahmini için değil, "
                         "yalnızca risk sıralaması (AUC) için kullanılmalıdır.")
    else:
        dogruluk_notu = f"Doğruluk ({m['accuracy_mean']}) tabanı ({m['baseline_accuracy']}) geçiyor."
    return f"""# Model kartı: Alarmlar Sustu risk modeli (v2)

## Amaç
Oyuncu bir karar ekranına girerken, o kararda **yanlış (B) seçme riskini** tahmin eder.
Risk {config["risk_threshold"]} veya üstündeyse uygulama davranışını değiştirir
("Deneyimliyim" oyuncusunda 60 sn geri sayım kalkar, tutor kendiliğinden bir soru sorar).

## Girdiler (bu sırayla) ve çıktı
{", ".join(f"`{f['name']}`" for f in config["features"])}.
Çıktı: `probabilities` `[n, 2]`; indeks 1 = yanlış seçme olasılığı.
Sözleşme: `config.json` (özellik sırası ve sınıf etiketleri).

## Veri
`data/oturumlar.csv`: {v["rows"]} satır, {v["sessions"]} oturum. Kaynak dağılımı (satır): {v["sources"]}.
{kaynak_notu}
Kişisel veri yoktur (KVKK): oturum kimliği rastgele üretilir.

## Metrikler (5 katlı çapraz doğrulama, katlar oturuma göre ayrıldı)
| Metrik | Değer |
|---|---|
| ROC-AUC (ortalama) | {m["roc_auc_mean"]} (std {m["roc_auc_std"]}) |
| Doğruluk (ortalama) | {m["accuracy_mean"]} |
| Taban doğruluk (hep çoğunluk sınıfı) | {m["baseline_accuracy"]} |
| Kabul eşiği | {config["acceptance"]["metric"]} >= {config["acceptance"]["min"]} |
| ONNX - sklearn maks fark | {m["onnx_max_diff"]} |

## Sınırlar
- {sinir_notu}
- Veri küçük ({v["rows"]} satır). Sınıflar dengesiz, bu yüzden doğruluk yerine AUC kabul ölçütüdür.
- {dogruluk_notu}

## Kullanılmaması gereken durumlar
- Gerçek bir öğrencinin notlandırılması, elenmesi veya değerlendirilmesi için.
- Gerçek hasta veya sağlık kararları için (senaryo kurgusaldır).
- Kişi bazlı profil çıkarmak için (oturum kimliği rastgeledir, saklanmaz).
"""


def main():
    if not VERI.exists():
        sys.exit(f"HATA: {VERI} yok. Önce: python data/sentetik_uret.py")
    veri = pd.read_csv(VERI)
    X, y, gruplar = veri[OZELLIKLER], veri[HEDEF], veri["oturum_id"]

    # --- eval kapısı: çapraz doğrulama (veri sızıntısı yok: oturuma göre katlar) ---
    cv = GroupKFold(n_splits=5)
    sonuc = cross_validate(yeni_model(), X, y, groups=gruplar, cv=cv,
                           scoring=["roc_auc", "accuracy"])
    taban = cross_validate(DummyClassifier(strategy="most_frequent"), X, y,
                           groups=gruplar, cv=cv, scoring=["accuracy"])
    metrikler = {
        "roc_auc_mean": round(float(sonuc["test_roc_auc"].mean()), 4),
        "roc_auc_std": round(float(sonuc["test_roc_auc"].std()), 4),
        "accuracy_mean": round(float(sonuc["test_accuracy"].mean()), 4),
        "baseline_accuracy": round(float(taban["test_accuracy"].mean()), 4),
    }
    print(f"çapraz doğrulama: {metrikler}")

    if metrikler["roc_auc_mean"] < KABUL_ESIGI:
        sys.exit(f"EVAL KAPISI KAPALI: ROC-AUC {metrikler['roc_auc_mean']} < {KABUL_ESIGI}. "
                 "Artefakt yazılmadı, model yayınlanmaz.")
    print(f"eval kapısı geçildi (ROC-AUC >= {KABUL_ESIGI})")

    # --- kapı geçildi: tüm veriyle eğit, paketle ---
    model = yeni_model().fit(X, y)
    MODEL_DIR.mkdir(exist_ok=True)
    fark = onnx_aktar(model, X)
    metrikler["onnx_max_diff"] = float(f"{fark:.2e}")

    config = {
        "title": "Alarmlar Sustu risk modeli (v2)",
        "description": "Oyuncunun bu kararda yanlış (B) seçme riskini tahmin eder.",
        "target": HEDEF,
        "class_labels": SINIFLAR,
        "classes": [str(c) for c in model.classes_],
        "features": [{"name": f, "label": f, "example": float(ORNEK[f])} for f in OZELLIKLER],
        "input_name": "input",
        "output_name": "probabilities",
        "risk_threshold": RISK_ESIGI,
        "acceptance": {"metric": KABUL_METRIGI, "min": KABUL_ESIGI},
        "metrics": metrikler,
        "data": {
            "rows": int(len(veri)),
            "sessions": int(veri["oturum_id"].nunique()),
            "sources": {k: int(v) for k, v in veri["kaynak"].value_counts().items()},
            "sha256": hashlib.sha256(VERI.read_bytes()).hexdigest(),
        },
        "seed": SEED,
        "sklearn_version": sklearn.__version__,
        "python_version": f"{sys.version_info.major}.{sys.version_info.minor}",
    }
    (MODEL_DIR / "config.json").write_text(
        json.dumps(config, indent=2, ensure_ascii=False), encoding="utf-8")
    (MODEL_DIR / "README.md").write_text(model_karti(config), encoding="utf-8")
    print(f"model yazıldı: {MODEL_DIR}  (ONNX-sklearn maks fark {fark:.1e})")


if __name__ == "__main__":
    main()