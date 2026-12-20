import { ChoiceKey, Level } from "./story";

// Bir kararın ölçümü (App.tsx bunu dolduracak)
export interface KararOlcumu {
  choice: ChoiceKey;
  timedOut: boolean;
  seconds: number; // bu kararda seçim yapana kadar geçen süre
  hints: number; // bu kararda istenen ipucu sayısı
}

export const CSV_BASLIK =
  "oturum_id,kaynak,seviye,karar_no,onceki_yanlis_sayisi,onceki_ortalama_sure_sn,onceki_ipucu_sayisi,karar_suresi_sn,ipucu_sayisi,sure_doldu,yanlis_secti";

// Rastgele 8 karakterlik kimlik. Kişiyi tanımlamaz (KVKK).
export function yeniOturumId(): string {
  const harfler = "abcdefghijklmnopqrstuvwxyz0123456789";
  const rastgele = new Uint8Array(8);
  crypto.getRandomValues(rastgele);
  return Array.from(rastgele, (b) => harfler[b % harfler.length]).join("");
}

// Her karar için bir CSV satırı üretir. "onceki_*" sütunları yalnızca
// o karardan ÖNCEKİ kararlardan hesaplanır (veri sızıntısı olmasın).
export function satirlariUret(
  oturumId: string,
  level: Level,
  olcumler: KararOlcumu[]
): string[] {
  const seviye = level === "Deneyimliyim" ? 1 : 0;

  return olcumler.map((karar, i) => {
    const onceki = olcumler.slice(0, i);
    const oncekiYanlis = onceki.filter((k) => k.choice === "B").length;
    const oncekiIpucu = onceki.reduce((toplam, k) => toplam + k.hints, 0);
    const oncekiOrtSure =
      onceki.length === 0
        ? 0
        : onceki.reduce((toplam, k) => toplam + k.seconds, 0) / onceki.length;

    return [
      oturumId,
      "gercek",
      seviye,
      i + 1,
      oncekiYanlis,
      oncekiOrtSure.toFixed(1),
      oncekiIpucu,
      karar.seconds.toFixed(1),
      karar.hints,
      karar.timedOut ? 1 : 0,
      karar.choice === "B" ? 1 : 0,
    ].join(",");
  });
}