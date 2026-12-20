import { useState } from "react";
import { AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react";
import {
  BAD_ENDING_TITLE,
  DECISIONS,
  DecisionRecord,
  GOOD_ENDING_TITLE,
  HERO_IMAGE,
  Level,
  Role,
} from "../data/story";
import { CSV_BASLIK } from "../data/oturumKaydi";
import { SceneVisual } from "./SceneVisual";

interface EndingScreenProps {
  records: DecisionRecord[];
  level: Level;
  role: Role;
  onReplay: () => void;
  csvSatirlari: string[] | null;
}

export function EndingScreen({
  records,
  level,
  role,
  onReplay,
  csvSatirlari,
}: EndingScreenProps) {
  const [kopyalandi, setKopyalandi] = useState(false);
  const csvMetni = csvSatirlari ? csvSatirlari.join("\n") : "";

  async function handleKopyala() {
    try {
      await navigator.clipboard.writeText(csvMetni);
      setKopyalandi(true);
    } catch {
      setKopyalandi(false);
    }
  }

  const failedRecords = records.filter((item) => item.choice === "B");
  const isGoodEnding = failedRecords.length === 0;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-start">
      <div className="lg:col-span-5">
        <SceneVisual
          src={HERO_IMAGE}
          alt="Ada Hastanesi yenidoğan yoğun bakım merkezi, vardiya sonu"
          kicker={isGoodEnding ? "Tüm kararlar güvenli" : "Kesinti raporu"}
          clockTime="03:20"
          aspectClass="aspect-video"
        />
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
            {isGoodEnding ? (
              <CheckCircle2
                className="h-5 w-5 text-[#93CCFF] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="h-5 w-5 text-[#F97316] shrink-0"
                aria-hidden="true"
              />
            )}
            <span>
              {role} · {level}
            </span>
          </div>

          <h2
            data-testid="ending-title"
            className={`text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance ${
              isGoodEnding ? "text-[#93CCFF]" : "text-[#F97316]"
            }`}
          >
            {isGoodEnding ? GOOD_ENDING_TITLE : BAD_ENDING_TITLE}
          </h2>

          {isGoodEnding ? (
            <p className="text-[15px] sm:text-base leading-relaxed text-slate-200 max-w-2xl">
              Yedek sunucuya zamanında geçtin, düzeltmeyi simülasyonda doğruladın
              ve bildirimlerde bebek adlarını maskeleyerek KVKK uyumluluğunu
              korudun.
            </p>
          ) : (
            <div
              data-testid="ending-causes"
              className="rounded-2xl bg-[#2A1410] border border-[#F97316]/35 p-4 sm:p-5 space-y-2.5"
            >
              <p className="text-sm sm:text-[15px] font-semibold text-white">
                Soruna yol açan karar{failedRecords.length > 1 ? "lar" : ""}:
              </p>
              <ul className="space-y-2 text-sm text-orange-100">
                {failedRecords.map((item) => {
                  const decisionMeta = DECISIONS.find(
                    (d) => d.id === item.decisionId
                  );
                  return (
                    <li key={item.decisionId} className="leading-relaxed">
                      {decisionMeta?.failureSummary}
                      {item.timedOut ? " (süre dolduğu için B seçildi)" : ""}.
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <section
          data-testid="ending-summary"
          aria-label="Karar özeti"
          className="divide-y divide-[#93CCFF]/15 border-t border-b border-[#93CCFF]/15"
        >
          {records.map((record) => {
            const meta = DECISIONS.find((d) => d.id === record.decisionId);
            const passed = record.choice === "A";
            return (
              <div
                key={record.decisionId}
                className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-white">
                    {record.label}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-300">
                    {record.choice === "A"
                      ? meta?.optionA.label
                      : meta?.optionB.label}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-xs sm:text-sm font-medium">
                  {passed ? (
                    <>
                      <CheckCircle2
                        className="h-4 w-4 text-[#93CCFF]"
                        aria-hidden="true"
                      />
                      <span className="text-[#93CCFF]">Seçim A · Güvenli</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle
                        className="h-4 w-4 text-[#F97316]"
                        aria-hidden="true"
                      />
                      <span className="text-[#F97316]">
                        {record.timedOut
                          ? "Süre doldu · B"
                          : "Seçim B · Riskli"}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {csvSatirlari && (
          <section
            data-testid="veri-kutusu"
            className="rounded-2xl border border-[#93CCFF]/25 bg-[#111C3D] p-4 space-y-3"
          >
            <p className="text-sm font-semibold text-white">
              Veri toplama modu: bu oturumun {csvSatirlari.length} satırı
            </p>
            <p className="text-xs text-slate-300">
              Aşağıdaki satırları kopyalayıp bana gönder. Kişisel bilgi içermez.
            </p>
            <pre
              data-testid="veri-satirlari"
              className="overflow-x-auto rounded-lg bg-[#0A122A] p-3 text-xs text-[#93CCFF]"
            >
              {csvMetni}
            </pre>
            <button
              type="button"
              data-testid="veri-kopyala"
              onClick={handleKopyala}
              className="min-h-[44px] rounded-xl border border-[#93CCFF]/40 px-4 py-2 text-sm font-medium text-[#93CCFF] hover:bg-[#17254E] hover:text-white"
            >
              {kopyalandi ? "Kopyalandı" : "Satırları kopyala"}
            </button>
            <p className="text-[11px] text-slate-400">
              Sütunlar: {CSV_BASLIK}
            </p>
          </section>
        )}

        <div className="pt-1">
          <button
            type="button"
            data-testid="replay-button"
            onClick={onReplay}
            className="inline-flex min-h-[50px] w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-base font-semibold text-[#0A122A] transition-all hover:bg-[#EA660C] active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Yeniden oyna</span>
          </button>
        </div>
      </div>
    </div>
  );
}