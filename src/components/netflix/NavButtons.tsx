"use client";

import { ArrowLeft, House } from "lucide-react";
import { useApp } from "@/lib/store";

/**
 * Back + Home navigation cluster.
 * - `compact`: icon-only pills (tight chrome, e.g. the player top bar).
 * - default: icon-only on phones, icon + label from `sm:` up (detail screens).
 */
export default function NavButtons({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const back = useApp((s) => s.back);
  const goHome = useApp((s) => s.goHome);

  const pill = compact
    ? "p-2.5"
    : "p-2.5 sm:px-3.5 sm:py-2";

  return (
    <div className={`flex items-center gap-2 ${className}`} role="navigation" aria-label="Back and home">
      <button
        onClick={back}
        aria-label="Go back to previous screen"
        title="Back"
        className={`inline-flex items-center gap-1.5 bg-black/60 hover:bg-black/90 backdrop-blur text-white rounded-full ring-1 ring-white/15 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e50914] ${pill}`}
      >
        <ArrowLeft className="w-5 h-5 shrink-0" />
        {!compact && (
          <span className="hidden sm:inline text-sm font-medium">Back</span>
        )}
      </button>
      <button
        onClick={goHome}
        aria-label="Go to home screen"
        title="Home"
        className={`inline-flex items-center gap-1.5 bg-black/60 hover:bg-black/90 backdrop-blur text-white rounded-full ring-1 ring-white/15 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e50914] ${pill}`}
      >
        <House className="w-5 h-5 shrink-0" />
        {!compact && (
          <span className="hidden sm:inline text-sm font-medium">Home</span>
        )}
      </button>
    </div>
  );
}
