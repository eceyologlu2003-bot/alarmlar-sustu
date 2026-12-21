import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { modeliYukle, riskTahmin, RiskModeli } from "../data/riskModeli";

// Teşhis paneli: adres ?tani=1. Parite testi (Cypress) bu sayfadaki olasılığı
// Python referansıyla (tests/parite.json) karşılaştırır.
export function TaniPaneli() {
  const [model, setModel] = useState<RiskModeli | null>(null);
  const [durum, setDurum] = useState("Model yükleniyor...");
  const [degerler, setDegerler] = useState<Record<string, string>>({});
  const [p, setP] = useState("");

  useEffect(() => {
    let iptal = false;
    modeliYukle().then((m) => {
      if (iptal) {
        return;
      }
      if (!m) {
        setDurum("Model yüklenemedi");
        return;
      }
      setModel(m);
      setDegerler(
        Object.fromEntries(m.config.features.map((f) => [f.name, String(f.example)]))
      );
      setDurum("Hazır");
    });
    return () => {
      iptal = true;
    };
  }, []);

  async function tahminEt(e: FormEvent) {
    e.preventDefault();
    if (!model) {
      return;
    }
    const girdi = Object.fromEntries(
      model.config.features.map((f) => [f.name, Number(degerler[f.name])])
    );
    const sonuc = await riskTahmin(model, girdi);
    setP(sonuc.toFixed(6));
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold text-white">Model teşhis paneli</h1>
      <p data-cy="durum" className="text-sm text-slate-300">
        {durum}
      </p>
      <form onSubmit={tahminEt} className="space-y-3">
        {model?.config.features.map((f) => (
          <label key={f.name} className="block text-sm text-slate-200">
            {f.name}
            <input
              data-cy={`in-${f.name}`}
              type="number"
              step="any"
              required
              value={degerler[f.name] ?? ""}
              onChange={(e) =>
                setDegerler((onceki) => ({ ...onceki, [f.name]: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-[#93CCFF]/30 bg-[#111C3D] p-2 text-white"
            />
          </label>
        ))}
        <button
          data-cy="tahmin"
          type="submit"
          disabled={!model}
          className="rounded-xl bg-[#F97316] px-5 py-2.5 font-semibold text-[#0A122A] disabled:opacity-40"
        >
          Tahmin et
        </button>
      </form>
      <p className="text-slate-200">
        Yanlış seçme olasılığı: <span data-cy="p">{p}</span>
      </p>
    </div>
  );
}