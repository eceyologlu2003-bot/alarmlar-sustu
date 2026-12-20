import { FormEvent, useState } from "react";
import { Loader2, Send, X } from "lucide-react";

export interface TutorEntry {
  sender: "user" | "tutor";
  text: string;
}

interface TutorBoxProps {
  entries: TutorEntry[];
  loading: boolean;
  error: string | null;
  onSendFollowUp: (message: string) => void;
  onRetry: () => void;
  onClose: () => void;
}

export function TutorBox({
  entries,
  loading,
  error,
  onSendFollowUp,
  onRetry,
  onClose,
}: TutorBoxProps) {
  const [draft, setDraft] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || loading) {
      return;
    }
    setDraft("");
    onSendFollowUp(trimmed);
  }

  return (
    <section
      data-testid="tutor-box"
      aria-label="Yönlendirici Eğitmen"
      className="rounded-2xl bg-[#111C3D] border border-[#93CCFF]/25 p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#93CCFF]/15 pb-3">
        <div>
          <h3 className="text-base font-semibold text-[#93CCFF]">
            Yönlendirici Eğitmen
          </h3>
          <p className="mt-0.5 text-xs text-slate-300">
            Doğrudan cevap vermez; doğru soruyu sormana yardımcı olur.
          </p>
        </div>
        <button
          type="button"
          data-testid="tutor-close"
          onClick={onClose}
          aria-label="Eğitmen kutusunu kapat"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-[#17254E] hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-3" role="log" aria-live="polite">
        {entries.map((entry, idx) => (
          <div
            key={`${entry.sender}-${idx}`}
            data-testid={entry.sender === "tutor" ? "tutor-message" : undefined}
            className={
              entry.sender === "tutor"
                ? "rounded-xl bg-[#0A122A]/80 border border-[#93CCFF]/15 px-4 py-3 text-sm sm:text-[15px] leading-relaxed text-slate-100"
                : "ml-6 rounded-xl bg-[#17254E] px-4 py-2.5 text-sm leading-relaxed text-[#93CCFF]"
            }
          >
            {entry.text}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2.5 rounded-xl bg-[#0A122A]/60 px-4 py-3 text-sm text-[#93CCFF]">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
            <span>Düşündürücü soru hazırlanıyor...</span>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-xl bg-[#2A1410] border border-[#F97316]/40 px-4 py-3 space-y-2.5">
            <p className="text-sm text-orange-100">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] rounded-lg border border-[#F97316]/50 px-4 py-2 text-xs font-medium text-[#F97316] transition-colors hover:bg-[#F97316]/10"
            >
              Tekrar dene
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          data-testid="tutor-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={loading}
          placeholder="Düşünceni veya sorunu yaz..."
          maxLength={300}
          className="min-h-[44px] flex-1 rounded-xl bg-[#0A122A] border border-[#93CCFF]/20 px-3.5 text-sm text-white placeholder:text-slate-400 focus:border-[#93CCFF] disabled:opacity-60"
        />
        <button
          type="submit"
          data-testid="tutor-send"
          disabled={loading || !draft.trim()}
          aria-label="Mesaj gönder"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#93CCFF] px-3.5 text-[#0A122A] font-semibold transition-colors hover:bg-[#B2DCFF] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
