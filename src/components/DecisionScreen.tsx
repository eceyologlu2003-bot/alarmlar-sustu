import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
} from "lucide-react";
import {
  ChoiceKey,
  DecisionStep,
  Goal,
  Level,
  Role,
} from "../data/story";
import { SceneVisual } from "./SceneVisual";
import { TutorBox, TutorEntry } from "./TutorBox";

interface DecisionScreenProps {
  decision: DecisionStep;
  stepIndex: number;
  totalSteps: number;
  level: Level;
  role: Role;
  goal: Goal;
  selectedChoice: ChoiceKey | null;
  timedOut: boolean;
  onChoose: (choice: ChoiceKey, isTimeout: boolean) => void;
  onContinue: () => void;
  onHint: () => void;
  riskYuksek: boolean;
  riskDegeri: number | null;
}

const EXPERIENCED_SECONDS = 60;

export function DecisionScreen({
  decision,
  stepIndex,
  totalSteps,
  level,
  role,
  goal,
  selectedChoice,
  timedOut,
  onChoose,
  onContinue,
  onHint,
  riskYuksek,
  riskDegeri,
}: DecisionScreenProps) {
  const isBeginner = level === "Yeni başladım";
  const isExperienced = level === "Deneyimliyim";
  const isFeedbackPhase = selectedChoice !== null;
  const isGoalFocus = goal === decision.goalMatch;

  const [timeLeft, setTimeLeft] = useState(EXPERIENCED_SECONDS);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorEntries, setTutorEntries] = useState<TutorEntry[]>([]);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [lastPromptMessage, setLastPromptMessage] = useState<string | undefined>(
    undefined
  );

  const onChooseRef = useRef(onChoose);
  onChooseRef.current = onChoose;
  const timeoutFiredRef = useRef(false);

  // Reset local per-decision states when moving to the next decision
  useEffect(() => {
    setTimeLeft(EXPERIENCED_SECONDS);
    setTutorOpen(false);
    setTutorEntries([]);
    setTutorLoading(false);
    setTutorError(null);
    setLastPromptMessage(undefined);
    timeoutFiredRef.current = false;
  }, [decision.id]);

  // Countdown timer for "Deneyimliyim"
  useEffect(() => {
    // Model yüksek risk dedi: süre baskısı kalkar (v2 davranışı)
    if (!isExperienced || isFeedbackPhase || riskYuksek) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          if (!timeoutFiredRef.current) {
            timeoutFiredRef.current = true;
            onChooseRef.current("B", true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [decision.id, isExperienced, isFeedbackPhase, riskYuksek]);

  // Model yüksek risk dedi: eğitmen kendiliğinden bir soru sorar.
  // (Bu bir "ipucu isteği" sayılmaz, ipucu sayacı artmaz.)
  useEffect(() => {
    if (riskYuksek && !isFeedbackPhase && tutorEntries.length === 0 && !tutorLoading) {
      setTutorOpen(true);
      void requestTutorQuestion([]);
    }
  }, [riskYuksek, decision.id]);

  async function requestTutorQuestion(
    historyToSend: TutorEntry[],
    followUpMessage?: string
  ) {
    setTutorLoading(true);
    setTutorError(null);
    setLastPromptMessage(followUpMessage);

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decisionId: decision.id,
          level,
          role,
          goal,
          history: historyToSend,
          message: followUpMessage,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        question?: string;
        error?: string;
        details?: string;
        status?: number;
      };

      if (!response.ok || !payload.question) {
        console.error("[AI Tutor API Error]", {
          httpStatus: response.status,
          apiStatus: payload.status,
          error: payload.error,
          details: payload.details || "Sunucudan ayrıntı dönmedi.",
        });
        throw new Error(
          payload.error || "Eğitmen şu an yanıt veremedi. Lütfen tekrar dene."
        );
      }

      setTutorEntries((prev) => [
        ...prev,
        { sender: "tutor", text: payload.question! },
      ]);
    } catch (err) {
      console.error("[AI Tutor Error]", err);
      const msg =
        err instanceof Error
          ? err.message
          : "Eğitmen şu an yanıt veremedi. Lütfen tekrar dene.";
      setTutorError(msg);
    } finally {
      setTutorLoading(false);
    }
  }

  function handleOpenHint() {
    onHint();
    setTutorOpen(true);
    if (tutorEntries.length === 0 && !tutorLoading) {
      void requestTutorQuestion([]);
    }
  }

  function handleSendFollowUp(message: string) {
    const priorHistory = [...tutorEntries];
    setTutorEntries([...priorHistory, { sender: "user", text: message }]);
    void requestTutorQuestion(priorHistory, message);
  }

  function handleRetryTutor() {
    const priorHistory =
      lastPromptMessage &&
      tutorEntries.length > 0 &&
      tutorEntries[tutorEntries.length - 1].sender === "user"
        ? tutorEntries.slice(0, -1)
        : tutorEntries;
    void requestTutorQuestion(priorHistory, lastPromptMessage);
  }

  const chosenOption =
    selectedChoice === "A" ? decision.optionA : decision.optionB;
  const whatText = timedOut
    ? decision.timeoutWhatHappened
    : chosenOption.whatHappened;
  const whyText = timedOut
    ? decision.timeoutWhyItHappened
    : chosenOption.whyItHappened;
  const isCorrectChoice = selectedChoice === "A" && !timedOut;
  const formattedSeconds = `00:${String(timeLeft).padStart(2, "0")}`;
  const isUrgent = isExperienced && !isFeedbackPhase && timeLeft <= 15;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10 lg:items-start">
      <div className="lg:col-span-5 space-y-4">
        <SceneVisual
          src={decision.imagePath}
          alt={decision.imageAlt}
          kicker={decision.label}
          clockTime={decision.clockTime}
          aspectClass="aspect-video"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#93CCFF]/15 pb-3 text-xs sm:text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">
              Adım {stepIndex + 1}/{totalSteps}
            </span>
            <span aria-hidden="true">·</span>
            <span>{decision.category}</span>
            {isGoalFocus && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#93CCFF] font-medium">Öncelikli hedefin</span>
              </>
            )}
          </div>
          <span
            data-testid="scene-clock"
            className="font-mono font-semibold text-[#93CCFF] tabular-nums"
          >
            {decision.clockTime}
          </span>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2
              data-testid="scene-title"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance"
            >
              {decision.title}
            </h2>

            {isExperienced && !isFeedbackPhase && !riskYuksek && (
              <div
                data-testid="decision-timer"
                role="timer"
                aria-label={`Kalan süre ${timeLeft} saniye`}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-base font-semibold tabular-nums shrink-0 ${
                  isUrgent
                    ? "bg-[#2A1410] border-[#F97316] text-[#F97316]"
                    : "bg-[#111C3D] border-[#93CCFF]/25 text-[#93CCFF]"
                }`}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>{formattedSeconds}</span>
              </div>
            )}
          </div>

          <p
            data-testid="scene-body"
            className="text-[15px] sm:text-base leading-relaxed text-slate-200 max-w-2xl"
          >
            {decision.roleNarration[role]}
          </p>
          <p className="text-sm text-[#93CCFF]/90">{decision.contextLine}</p>
        </div>

        {riskYuksek && !isFeedbackPhase && (
          <p
            data-testid="model-notu"
            className="rounded-xl border border-[#F97316]/40 bg-[#2A1410] p-3 text-xs sm:text-sm text-orange-100"
          >
            Model: bu karar için risk yüksek
            {riskDegeri !== null ? ` (%${Math.round(riskDegeri * 100)})` : ""}.{" "}
            {isExperienced ? "Süre baskısı kaldırıldı. " : ""}Eğitmen sana bir soru soruyor.
          </p>
        )}

        {!isFeedbackPhase ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5">
              <button
                type="button"
                data-testid="choice-a"
                onClick={() => onChoose("A", false)}
                className="group flex min-h-[64px] w-full items-start gap-4 rounded-2xl bg-[#111C3D] border border-[#93CCFF]/25 p-4 sm:p-5 text-left transition-colors hover:border-[#F97316] hover:bg-[#17254E] active:scale-[0.99]"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A122A] border border-[#93CCFF]/30 font-mono text-sm font-bold text-[#93CCFF] group-hover:border-[#F97316] group-hover:text-[#F97316]">
                  A
                </span>
                <span className="text-[15px] sm:text-base font-medium leading-snug text-white pt-1">
                  {decision.optionA.label}
                </span>
              </button>

              <button
                type="button"
                data-testid="choice-b"
                onClick={() => onChoose("B", false)}
                className="group flex min-h-[64px] w-full items-start gap-4 rounded-2xl bg-[#111C3D] border border-[#93CCFF]/25 p-4 sm:p-5 text-left transition-colors hover:border-[#F97316] hover:bg-[#17254E] active:scale-[0.99]"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A122A] border border-[#93CCFF]/30 font-mono text-sm font-bold text-[#93CCFF] group-hover:border-[#F97316] group-hover:text-[#F97316]">
                  B
                </span>
                <span className="text-[15px] sm:text-base font-medium leading-snug text-white pt-1">
                  {decision.optionB.label}
                </span>
              </button>
            </div>

            {!isBeginner && tutorOpen && (
              <TutorBox
                entries={tutorEntries}
                loading={tutorLoading}
                error={tutorError}
                onSendFollowUp={handleSendFollowUp}
                onRetry={handleRetryTutor}
                onClose={() => setTutorOpen(false)}
              />
            )}

            {isBeginner && (
              <div className="pt-1 space-y-4">
                <button
                  type="button"
                  data-testid="hint-button"
                  onClick={handleOpenHint}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#93CCFF]/40 bg-[#111C3D] px-4 py-2.5 text-sm font-medium text-[#93CCFF] transition-colors hover:bg-[#17254E] hover:text-white"
                >
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  <span>İpucu</span>
                </button>

                {tutorOpen && (
                  <TutorBox
                    entries={tutorEntries}
                    loading={tutorLoading}
                    error={tutorError}
                    onSendFollowUp={handleSendFollowUp}
                    onRetry={handleRetryTutor}
                    onClose={() => setTutorOpen(false)}
                  />
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              {isCorrectChoice ? (
                <>
                  <CheckCircle2
                    className="h-5 w-5 text-[#93CCFF] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[#93CCFF]">
                    Seçim {selectedChoice}: Güvenli karar
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle
                    className="h-5 w-5 text-[#F97316] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[#F97316]">
                    {timedOut
                      ? "Süre doldu: Seçim B işlendi"
                      : `Seçim ${selectedChoice}: Riskli karar`}
                  </span>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <article
                data-testid="result-what"
                className="rounded-2xl bg-[#111C3D] border border-[#93CCFF]/20 p-5 space-y-2"
              >
                <h3 className="text-base font-semibold text-white">Ne oldu?</h3>
                <p className="text-sm sm:text-[15px] leading-relaxed text-slate-200">
                  {whatText}
                </p>
              </article>

              <article
                data-testid="result-why"
                className="rounded-2xl bg-[#111C3D] border border-[#F97316]/30 p-5 space-y-2"
              >
                <h3 className="text-base font-semibold text-[#F97316]">
                  Neden oldu?
                </h3>
                <p className="text-sm sm:text-[15px] leading-relaxed text-slate-200">
                  {whyText}
                </p>
              </article>
            </div>

            <button
              type="button"
              data-testid="continue-button"
              onClick={onContinue}
              className="inline-flex min-h-[50px] w-full sm:w-auto sm:min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-base font-semibold text-[#0A122A] transition-all hover:bg-[#EA660C] active:scale-[0.98]"
            >
              <span>Devam</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}