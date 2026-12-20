import { useState } from "react";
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

  const currentDecision = DECISIONS[stepIndex];

  function handleStart() {
    if (!level || !role || !goal) {
      return;
    }
    setStepIndex(0);
    setSelectedChoice(null);
    setTimedOut(false);
    setRecords([]);
    setScreen("story");
  }

  function handleChoose(choice: ChoiceKey, isTimeout: boolean) {
    if (selectedChoice !== null) {
      return;
    }
    setSelectedChoice(choice);
    setTimedOut(isTimeout);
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
          />
        )}

        {screen === "ending" && level && role && (
          <EndingScreen
            records={records}
            level={level}
            role={role}
            onReplay={handleReplay}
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
