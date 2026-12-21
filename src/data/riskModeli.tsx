import { KararOlcumu } from "./oturumKaydi";
import { Level } from "./story";
import { MODEL_TABAN, ORT_WASM_YOLU } from "./modelAyar";

export interface ModelOzellik {
  name: string;
  example: number;
}

// config.json sözleşmesi (özellik sırası = girdi sırası)
export interface ModelConfig {
  features: ModelOzellik[];
  classes: string[];
  risk_threshold: number;
  input_name: string;
  output_name: string;
}

export interface RiskModeli {
  config: ModelConfig;
  oturum: any; // onnxruntime-web InferenceSession
}

// onnxruntime-web, index.html içindeki <script> ile global `ort` olarak gelir.
function ortAl(): any {
  const o = (globalThis as any).ort;
  if (!o) {
    throw new Error("onnxruntime-web yüklenemedi");
  }
  return o;
}

const onbellek = new Map<string, Promise<RiskModeli | null>>();

// Modeli yükler. Herhangi bir hata olursa null döner: uygulama v1 kurallarıyla
// çalışmaya devam eder (kabul örneği 8).
export function modeliYukle(taban: string = MODEL_TABAN): Promise<RiskModeli | null> {
  const var_ = onbellek.get(taban);
  if (var_) {
    return var_;
  }
  const sozu = (async () => {
    try {
      const ort = ortAl();
      ort.env.wasm.wasmPaths = ORT_WASM_YOLU;
      const yanit = await fetch(taban + "config.json", { cache: "no-store" });
      if (!yanit.ok) {
        throw new Error("config.json " + yanit.status);
      }
      const config = (await yanit.json()) as ModelConfig;
      const oturum = await ort.InferenceSession.create(taban + "model.onnx");
      return { config, oturum } as RiskModeli;
    } catch (hata) {
      console.warn("[Model] yüklenemedi, v1 kurallarına dönülüyor:", hata);
      return null;
    }
  })();
  onbellek.set(taban, sozu);
  return sozu;
}

// Modelin girdileri: train.py / data/SOZLUK.md ile AYNI hesap (onceki_* yalnız
// önceki kararlardan). Eğitim ile uygulama arasında fark olmasın diye
// oturumKaydi.ts içindeki satirlariUret ile aynı mantık, aynı yuvarlama (1 ondalık).
export function ozellikler(
  level: Level,
  kararNo: number,
  onceki: KararOlcumu[]
): Record<string, number> {
  const yanlis = onceki.filter((k) => k.choice === "B").length;
  const ipucu = onceki.reduce((toplam, k) => toplam + k.hints, 0);
  const ort =
    onceki.length === 0
      ? 0
      : onceki.reduce((toplam, k) => toplam + k.seconds, 0) / onceki.length;
  return {
    seviye: level === "Deneyimliyim" ? 1 : 0,
    karar_no: kararNo,
    onceki_yanlis_sayisi: yanlis,
    onceki_ortalama_sure_sn: Number(ort.toFixed(1)),
    onceki_ipucu_sayisi: ipucu,
  };
}

// "Yanlış seçme" (sınıf "1") olasılığını döndürür.
export async function riskTahmin(
  model: RiskModeli,
  girdi: Record<string, number>
): Promise<number> {
  const ort = ortAl();
  const { features, input_name, output_name, classes } = model.config;
  const x = new ort.Tensor(
    "float32",
    Float32Array.from(features.map((f) => girdi[f.name])),
    [1, features.length]
  );
  const cikti = await model.oturum.run({ [input_name]: x });
  const p = Array.from(cikti[output_name].data as Float32Array);
  return Number(p[classes.indexOf("1")]);
}