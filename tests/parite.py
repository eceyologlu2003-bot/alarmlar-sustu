"""Test Kahini (Oracle): aynı model.onnx'i Python'da çalıştırır.

Kullanım:
  python tests/parite.py           -> tests/parite.json dosyasını (yeniden) üretir
  python tests/parite.py --kontrol -> parite.json'daki değerlerin hâlâ aynı çıktığını doğrular

parite.json: 5 referans girdi ve Python'un (Oracle) verdiği "yanlış seçme" olasılığı.
Cypress (cypress/e2e/model.cy.js) aynı girdileri uygulamaya (/?tani=1) yazar ve
sonucu bu değerlerle 1e-4 hata toleransıyla karşılaştırır (diferansiyel test).
"""
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort

KOK = Path(__file__).resolve().parent.parent
TOLERANS = 1e-4

# 5 referans girdi (sırası model/config.json -> features sırasıyla aynı)
GIRDILER = [
    {"seviye": 0, "karar_no": 2, "onceki_yanlis_sayisi": 1, "onceki_ortalama_sure_sn": 12.5, "onceki_ipucu_sayisi": 1},
    {"seviye": 1, "karar_no": 1, "onceki_yanlis_sayisi": 0, "onceki_ortalama_sure_sn": 0.0, "onceki_ipucu_sayisi": 0},
    {"seviye": 1, "karar_no": 3, "onceki_yanlis_sayisi": 2, "onceki_ortalama_sure_sn": 3.2, "onceki_ipucu_sayisi": 0},
    {"seviye": 0, "karar_no": 3, "onceki_yanlis_sayisi": 0, "onceki_ortalama_sure_sn": 40.0, "onceki_ipucu_sayisi": 2},
    {"seviye": 0, "karar_no": 2, "onceki_yanlis_sayisi": 1, "onceki_ortalama_sure_sn": 4.5, "onceki_ipucu_sayisi": 0},
]


def olasiliklar():
    config = json.loads((KOK / "model" / "config.json").read_text(encoding="utf-8"))
    sirali = [f["name"] for f in config["features"]]
    oturum = ort.InferenceSession(str(KOK / "model" / "model.onnx"))
    sonuc = []
    for girdi in GIRDILER:
        x = np.array([[girdi[ad] for ad in sirali]], dtype=np.float32)
        p = oturum.run([config["output_name"]], {config["input_name"]: x})[0]
        sonuc.append(float(p[0][config["classes"].index("1")]))
    return sonuc


def main():
    p_listesi = olasiliklar()
    yol = KOK / "tests" / "parite.json"
    if "--kontrol" in sys.argv:
        kayit = json.loads(yol.read_text(encoding="utf-8"))
        for ornek, p in zip(kayit["ornekler"], p_listesi):
            fark = abs(ornek["p"] - p)
            if fark >= TOLERANS:
                sys.exit(f"HATA: parite.json eski, fark {fark:.2e}. python tests/parite.py ile yenile.")
        print("parite.json güncel.")
        return
    veri = {
        "aciklama": "Python (Oracle) ile üretilen referans olasılıklar: yanlış seçme (sınıf 1).",
        "tolerans": TOLERANS,
        "ornekler": [{"girdi": g, "p": p} for g, p in zip(GIRDILER, p_listesi)],
    }
    yol.write_text(json.dumps(veri, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"{len(p_listesi)} referans yazıldı: {yol}")
    for g, p in zip(GIRDILER, p_listesi):
        print(f"  p={p:.6f}  {g}")


if __name__ == "__main__":
    main()