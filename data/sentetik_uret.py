"""Sentetik oturum verisi üretici (data/oturumlar.csv).

Çalıştırma:  python data/sentetik_uret.py
Tohum (seed): 13 (sabit). Aynı tohum her zaman aynı CSV'yi üretir.

ÖNEMLİ: Bu veri GERÇEK oyuncu davranışı değildir. Aşağıdaki "üretici kuralı"
bizim VARSAYIMLARIMIZDIR. Model bu varsayımları öğrenir, gerçek davranışı
değil. Bu yüzden `kaynak` sütunu her satırda `sentetik` yazar.

Üretici kuralı (her oturumda 3 karar):
  1. seviye ~ Bernoulli(0.5): 0 = Yeni başladım, 1 = Deneyimliyim.
  2. Bir kararda yanlış (B) seçme olasılığı bir lojistik kuraldan gelir:
       logit = taban[karar_no] + 0.9*onceki_yanlis_sayisi
               + 0.8*(onceki_ortalama_sure_sn < 5 ve karar_no > 1)
               - 0.6*min(onceki_ipucu_sayisi, 2) - 0.3*seviye
     taban: karar 1 = -0.2, karar 2 = +0.3, karar 3 = +0.6
  3. Deneyimliyim oyuncusunda süre dolma olasılığı %8'dir. Süre dolarsa 60 sn
     geçmiş sayılır ve B seçilmiş olur (gerçek uygulamadaki kural).
  4. Karar süresi log-normal örneklenir. Yanlış seçenler daha hızlı karar verir
     (medyan 8 sn), doğru seçenler daha yavaş (medyan 22 sn). Deneyimliyim
     oyuncuları %30 daha hızlıdır. Süre en fazla 60 sn.
  5. İpucu sayısı: yalnız "Yeni başladım" oyuncusu ipucu alabilir
     (Poisson ortalaması 0.5, zor kararlarda biraz daha fazla).
Girdi sütunları "onceki_*" yalnızca önceki kararlardan hesaplanır.
"""
import csv
import math
import random
import string
from pathlib import Path

SEED = 13
OTURUM_SAYISI = 120
CIKTI = Path(__file__).parent / "oturumlar.csv"
BASLIK = [
    "oturum_id", "kaynak", "seviye", "karar_no",
    "onceki_yanlis_sayisi", "onceki_ortalama_sure_sn", "onceki_ipucu_sayisi",
    "karar_suresi_sn", "ipucu_sayisi", "sure_doldu", "yanlis_secti",
]
TABAN = {1: -0.2, 2: 0.3, 3: 0.6}


def sigmoid(x):
    return 1.0 / (1.0 + math.exp(-x))


def poisson(rng, lam):
    # Knuth algoritması (küçük lambda için yeterli)
    esik, k, p = math.exp(-lam), 0, 1.0
    while True:
        p *= rng.random()
        if p <= esik:
            return k
        k += 1


def oturum_uret(rng):
    oturum_id = "".join(rng.choice(string.ascii_lowercase + string.digits) for _ in range(8))
    seviye = 1 if rng.random() < 0.5 else 0
    satirlar, gecmis = [], []  # gecmis: (yanlis, sure, ipucu)
    for karar_no in (1, 2, 3):
        onceki_yanlis = sum(g[0] for g in gecmis)
        onceki_ipucu = sum(g[2] for g in gecmis)
        onceki_ort = sum(g[1] for g in gecmis) / len(gecmis) if gecmis else 0.0

        hizli = 1 if (gecmis and onceki_ort < 5) else 0
        logit = (TABAN[karar_no] + 0.9 * onceki_yanlis + 0.8 * hizli
                 - 0.6 * min(onceki_ipucu, 2) - 0.3 * seviye)
        yanlis = 1 if rng.random() < sigmoid(logit) else 0

        sure_doldu = 0
        if seviye == 1 and rng.random() < 0.08:
            sure_doldu, yanlis = 1, 1
        medyan = 8.0 if yanlis else 22.0
        if seviye == 1:
            medyan *= 0.7
        sure = min(60.0, max(1.0, rng.lognormvariate(math.log(medyan), 0.5)))
        if sure_doldu:
            sure = 60.0

        ipucu = 0
        if seviye == 0:
            ipucu = poisson(rng, 0.5 + 0.2 * (karar_no - 1))

        satirlar.append([
            oturum_id, "sentetik", seviye, karar_no, onceki_yanlis,
            f"{onceki_ort:.1f}", onceki_ipucu, f"{sure:.1f}", ipucu,
            sure_doldu, yanlis,
        ])
        gecmis.append((yanlis, sure, ipucu))
    return satirlar


def main():
    rng = random.Random(SEED)
    with open(CIKTI, "w", newline="", encoding="utf-8") as f:
        yazici = csv.writer(f, lineterminator="\n")
        yazici.writerow(BASLIK)
        for _ in range(OTURUM_SAYISI):
            yazici.writerows(oturum_uret(rng))
    print(f"{OTURUM_SAYISI * 3} satır yazıldı: {CIKTI}")


if __name__ == "__main__":
    main()