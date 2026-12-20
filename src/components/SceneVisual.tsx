import { useState } from "react";
import { Activity } from "lucide-react";

interface SceneVisualProps {
  src: string;
  alt: string;
  kicker?: string;
  clockTime?: string;
  className?: string;
  aspectClass?: string;
}

export function SceneVisual({
  src,
  alt,
  kicker,
  clockTime,
  className = "",
  aspectClass = "aspect-video",
}: SceneVisualProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-[#111C3D] border border-[#93CCFF]/15 ${aspectClass} ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#111C3D] via-[#0E1835] to-[#0A122A] p-6 text-center">
          <Activity className="h-8 w-8 text-[#93CCFF]/60" aria-hidden="true" />
          <p className="text-sm text-[#93CCFF]/80">{alt}</p>
        </div>
      )}

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A122A]/95 via-[#0A122A]/30 to-transparent"
        aria-hidden="true"
      />

      {(kicker || clockTime) && (
        <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-4 p-4 sm:p-5">
          {kicker && (
            <span className="text-xs sm:text-sm font-medium text-[#93CCFF] tracking-wide">
              {kicker}
            </span>
          )}
          {clockTime && (
            <span className="font-mono text-sm sm:text-base font-semibold text-[#F97316] tabular-nums">
              {clockTime}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
