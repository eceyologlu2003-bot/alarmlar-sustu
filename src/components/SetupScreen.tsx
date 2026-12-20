import { ArrowRight } from "lucide-react";
import {
  GOAL_OPTIONS,
  Goal,
  HERO_IMAGE,
  LEVEL_OPTIONS,
  Level,
  ROLE_OPTIONS,
  Role,
} from "../data/story";
import { SceneVisual } from "./SceneVisual";

interface SetupScreenProps {
  level: Level | null;
  role: Role | null;
  goal: Goal | null;
  onSelectLevel: (level: Level) => void;
  onSelectRole: (role: Role) => void;
  onSelectGoal: (goal: Goal) => void;
  onStart: () => void;
}

export function SetupScreen({
  level,
  role,
  goal,
  onSelectLevel,
  onSelectRole,
  onSelectGoal,
  onStart,
}: SetupScreenProps) {
  const canStart = Boolean(level && role && goal);
  const selectedLevelInfo = LEVEL_OPTIONS.find((item) => item.value === level);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-stretch">
      <div className="order-1 lg:order-2 lg:col-span-6 flex flex-col gap-5">
        <SceneVisual
          src={HERO_IMAGE}
          alt="Ada Hastanesi yenidoğan yoğun bakım merkezi izleme istasyonu, gece saat 03:00"
          kicker="Kurgusal senaryo · Sentetik veri"
          clockTime="03:00"
          aspectClass="aspect-video lg:aspect-auto lg:flex-1 lg:min-h-[380px]"
        />
        <p className="text-sm leading-relaxed text-slate-300">
          Ada Hastanesi yenidoğan yoğun bakımındaki 12 bebek monitörlere bağlı.
          Alarm servisi sessizce durdu. Üç kritik karar vererek sistemi
          güvenle ayağa kaldırman gerekiyor.
        </p>
      </div>

      <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-between gap-7">
        <div className="space-y-3">
          <p className="text-xs sm:text-sm font-medium text-[#93CCFF]">
            Ada Hastanesi · Gece Nöbeti
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] text-balance">
            Alarmlar Sustu
          </h1>
          <p className="text-[15px] sm:text-base leading-relaxed text-slate-300 max-w-xl">
            Başlamadan önce seviyeni, rolünü ve öğrenme hedefini seç. Giriş
            gerekmez; gerçek hasta verisi içermez.
          </p>
        </div>

        <div className="space-y-6">
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-white">Seviye</legend>
            <div className="flex flex-wrap gap-2.5">
              {LEVEL_OPTIONS.map((option) => {
                const active = level === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    data-testid={option.testId}
                    aria-pressed={active}
                    onClick={() => onSelectLevel(option.value)}
                    className={`min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? "bg-[#F97316] border-[#F97316] text-[#0A122A] font-semibold"
                        : "bg-[#111C3D] border-[#93CCFF]/20 text-slate-100 hover:border-[#93CCFF]/50 hover:bg-[#17254E]"
                    }`}
                  >
                    {option.value}
                  </button>
                );
              })}
            </div>
            {selectedLevelInfo && (
              <p className="text-xs text-[#93CCFF]/90 pt-0.5">
                {selectedLevelInfo.hint}
              </p>
            )}
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-white">Rol</legend>
            <div className="flex flex-wrap gap-2.5">
              {ROLE_OPTIONS.map((option) => {
                const active = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    data-testid={option.testId}
                    aria-pressed={active}
                    onClick={() => onSelectRole(option.value)}
                    className={`min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? "bg-[#93CCFF] border-[#93CCFF] text-[#0A122A] font-semibold"
                        : "bg-[#111C3D] border-[#93CCFF]/20 text-slate-100 hover:border-[#93CCFF]/50 hover:bg-[#17254E]"
                    }`}
                  >
                    {option.value}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-white">Hedef</legend>
            <div className="flex flex-wrap gap-2.5">
              {GOAL_OPTIONS.map((option) => {
                const active = goal === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    data-testid={option.testId}
                    aria-pressed={active}
                    onClick={() => onSelectGoal(option.value)}
                    className={`min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? "bg-[#93CCFF] border-[#93CCFF] text-[#0A122A] font-semibold"
                        : "bg-[#111C3D] border-[#93CCFF]/20 text-slate-100 hover:border-[#93CCFF]/50 hover:bg-[#17254E]"
                    }`}
                  >
                    {option.value}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="pt-2 space-y-2">
          <button
            type="button"
            data-testid="setup-start"
            disabled={!canStart}
            onClick={onStart}
            className="inline-flex min-h-[50px] w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-base font-semibold text-[#0A122A] transition-all hover:bg-[#EA660C] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#17254E] disabled:text-slate-400 disabled:border disabled:border-[#93CCFF]/15"
          >
            <span>Başla</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          {!canStart && (
            <p className="text-xs text-slate-400">
              Devam etmek için seviye, rol ve hedef seçmelisin.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
