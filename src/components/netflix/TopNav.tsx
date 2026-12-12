"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { seasons } from "@/lib/data";
import { Play } from "lucide-react";

export default function TopNav() {
  const goHome = useApp((s) => s.goHome);
  const [scrolled, setScrolled] = useState(false);
  const [resumeId, setResumeId] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const jumpToSeason = (n: number) => {
    document.getElementById(`season-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 pt-[var(--safe-t)] ${
        scrolled ? "bg-[#0a0a0f]/95 backdrop-blur hairline-b" : "bg-gradient-to-b from-black/80 to-transparent"
      }`}
    >
      <nav className="flex items-center justify-between gutter-x-contain h-14">
        <button onClick={goHome} className="flex items-baseline gap-2 group" aria-label="Stories &amp; Scripture — By Faith home">
          <span className="font-display text-[26px] sm:text-3xl leading-none tracking-[0.08em] text-[#e50914] group-hover:text-[#ff1f2d] transition-colors">
            BY FAITH
          </span>
          <span className="hidden md:inline text-[10px] uppercase tracking-[0.3em] text-white/60">
            Stories &amp; Scripture
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {seasons.map((s) => (
            <button
              key={s.n}
              onClick={() => jumpToSeason(s.n)}
              className="hidden sm:inline-block px-3 py-1.5 rounded-full text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            >
              S{s.n} {s.name}
            </button>
          ))}
          <button
            onClick={() => {
              if (resumeId) useApp.getState().openPlayer(resumeId);
              else jumpToSeason(1);
            }}
            onMouseEnter={() => {
              // pick most recent in-progress episode
              const p = useApp.getState().progress;
              const entries = Object.entries(p)
                .filter(([, v]) => !v.completed)
                .sort((a, b) => b[1].updatedAt - a[1].updatedAt);
              setResumeId(entries[0]?.[0] ?? null);
            }}
            className="flex items-center gap-1.5 bg-[#e50914] hover:bg-[#f6121d] text-white text-xs sm:text-sm font-semibold px-3 sm:px-4 py-1.5 rounded-md transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Play
          </button>
        </div>
      </nav>
    </header>
  );
}
