import { useEffect, useRef, useState } from "react";
import {
  ChoiceKey,
  DECISIONS,
  DecisionRecord,
  Goal,
  Level,
  Role,
} from "./data/story";
import { DecisionScreen } from "./components/DecisionScreen";
import { EndingScreen } from "./components/EndingScreen";
import { SetupScreen } from "./components/SetupScreen";
import { TaniPaneli } from "./components/TaniPaneli";
import { MODEL_ACIK } from "./data/modelAyar";
import {
  KararOlcumu,
  satirlariUret,
  yeniOturumId,
} from "./data/oturumKaydi";
import {
  modeliYukle,
  ozellikler,
  riskTahmin,
  RiskModeli,
} from "./data/riskModeli";

type ScreenMode = "setup" | "story" | "ending";

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>("setup");
  const [level, setLevel] = useState<Level | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<ChoiceKey | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [records, setRecords] = useState<DecisionRecord[]>([]);

  // Veri Toplama Modu: adres ?veri=1 ile açılırsa bitişte CSV satırları gösterilir
  const veriModu =
    new URLSearchParams(window.location.search).get("veri") === "1";
  const [olcumler, setOlcumler] = useState<KararOlcumu[]>([]);
  const [oturumId, setOturumId] = useState(() => yeniOturumId());
  const baslangicRef = useRef(Date.now());
  const ipucuRef = useRef(0);

  // Teşhis paneli (parite testi): adres ?tani=1
  const tani = new URLSearchParams(window.location.search).get("tani") === "1";

  // v2: risk modeli. Yüklenemezse model null kalır ve uygulama v1 kurallarıyla çalışır.
  const [model, setModel] = useState<RiskModeli | null>(null);
  const [risk, setRisk] = useState<{ adim: number; p: number } | null>(null);

  useEffect(() => {
    if (!MODEL_ACIK) {
      return;
    }
    let iptal = false;
    modeliYukle().then((m) => {
      if (!iptal) {
        setModel(m);
      }
    });
    return () => {
      iptal = true;
    };
  }, []);

  // Her karar ekranına girerken riski hesapla (yalnız önceki kararlardan).
  useEffect(() => {
    if (screen !== "story" || !model || !level) {
      setRisk(null);
      return;
    }
    let iptal = false;
    const girdi = ozellikler(level, stepIndex + 1, olcumler);
    riskTahmin(model, girdi)
      .then((p) => {
        if (!iptal) {
          console.info("[Model] karar", stepIndex + 1, "risk", p.toFixed(4));
          setRisk({ adim: stepIndex, p });
        }
      })
      .catch((hata) => {
        console.warn("[Model] tahmin hatası, v1 kuralları:", hata);
        if (!iptal) {
          setRisk(null);
        }
      });
    return () => {
      iptal = true;
    };
  }, [screen, stepIndex, model]);

  const riskDegeri = risk !== null && risk.adim === stepIndex ? risk.p : null;
  // Veri toplama modunda model yalnız GÖLGEDE çalışır (davranışı değiştirmez),
  // yoksa toplanan veri modelin etkisiyle kirlenir (bkz. RELEASE.md, Shadow).
  const riskYuksek =
    !veriModu &&
    model !== null &&
    riskDegeri !== null &&
    riskDegeri >= model.config.risk_threshold;

  const currentDecision = DECISIONS[stepIndex];

  function handleStart() {
    if (!level || !role || !goal) {
      return;
    }
    setStepIndex(0);
    setSelectedChoice(null);
    setTimedOut(false);
    setRecords([]);
    setOlcumler([]);
    setOturumId(yeniOturumId());
    baslangicRef.current = Date.now();
    ipucuRef.current = 0;
    setScreen("story");
  }

  function handleHint() {
    ipucuRef.current += 1;
  }

  function handleChoose(choice: ChoiceKey, isTimeout: boolean) {
    if (selectedChoice !== null) {
      return;
    }
    setSelectedChoice(choice);
    setTimedOut(isTimeout);
    const olcum: KararOlcumu = {
      choice,
      timedOut: isTimeout,
      seconds: (Date.now() - baslangicRef.current) / 1000,
      hints: ipucuRef.current,
    };
    setOlcumler((prev) => [...prev, olcum]);
    setRecords((prev) => [
      ...prev,
      {
        decisionId: currentDecision.id,
        label: currentDecision.label,
        choice,
        timedOut: isTimeout,
      },
    ]);
  }

  function handleContinue() {
    if (stepIndex + 1 < DECISIONS.length) {
      setStepIndex((prev) => prev + 1);
      setSelectedChoice(null);
      setTimedOut(false);
      baslangicRef.current = Date.now();
      ipucuRef.current = 0;
    } else {
      setScreen("ending");
    }
  }

  function handleReplay() {
    setScreen("setup");
    setStepIndex(0);
    setSelectedChoice(null);
    setTimedOut(false);
    setRecords([]);
    setOlcumler([]);
  }

  if (tani) {
    return <TaniPaneli />;
  }

  return (
    <div className="min-h-screen bg-[#0A122A] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-[#0A122A]/95 backdrop-blur-md border-b border-[#93CCFF]/12">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Alarmlar Sustu
          </span>

          {screen === "story" && role && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap shrink-0">
              <span>{role}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#93CCFF] font-mono tabular-nums">
                {stepIndex + 1}/{DECISIONS.length}
              </span>
            </div>
          )}

          <div className="flex items-center shrink-0">
            {screen !== "setup" ? (
              <button
                type="button"
                onClick={handleReplay}
                className="min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium text-[#93CCFF] transition-colors hover:bg-[#111C3D] hover:text-white whitespace-nowrap shrink-0"
              >
                Baştan al
              </button>
            ) : (
              <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                Ada Hastanesi
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex-1 w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {screen === "setup" && veriModu && (
          <p
            data-testid="veri-bilgi"
            className="mb-4 rounded-xl border border-[#93CCFF]/25 bg-[#111C3D] p-3 text-xs text-slate-300"
          >
            Veri toplama modu: yalnızca seçimlerin ve karar sürelerin kaydedilir.
            Ad, e-posta, konum gibi kişisel bilgi toplanmaz.
          </p>
        )}

        {screen === "setup" && (
          <SetupScreen
            level={level}
            role={role}
            goal={goal}
            onSelectLevel={setLevel}
            onSelectRole={setRole}
            onSelectGoal={setGoal}
            onStart={handleStart}
          />
        )}

        {screen === "story" && level && role && goal && (
          <DecisionScreen
            decision={currentDecision}
            stepIndex={stepIndex}
            totalSteps={DECISIONS.length}
            level={level}
            role={role}
            goal={goal}
            selectedChoice={selectedChoice}
            timedOut={timedOut}
            onChoose={handleChoose}
            onContinue={handleContinue}
            onHint={handleHint}
            riskYuksek={riskYuksek}
            riskDegeri={riskDegeri}
          />
        )}

        {screen === "ending" && level && role && (
          <EndingScreen
            records={records}
            level={level}
            role={role}
            onReplay={handleReplay}
            csvSatirlari={
              veriModu && level ? satirlariUret(oturumId, level, olcumler) : null
            }
          />
        )}
      </main>

      <footer className="border-t border-[#93CCFF]/10 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 text-xs text-slate-400">
          <span>Ada Hastanesi kurgusaldır · Yalnızca sentetik veri kullanılır</span>
          <span>Alarmlar Sustu</span>
        </div>
      </footer>
    </div>
  );
}