"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Check, Play, MessageCircle, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";
import type { Episode } from "@/lib/types";
import { talkMoments } from "@/lib/data";
import { useMounted } from "@/lib/useMounted";

function PosterCard({ ep, index }: { ep: Episode; index: number }) {
  const openDetail = useApp((s) => s.openDetail);
  const mounted = useMounted();
  const progress = useApp((s) => s.progress[ep.id]);
  const showProgress = mounted && progress;
  const pct = showProgress ? Math.round(((progress.reached + 1) / ep.scenes.length) * 100) : 0;
  const isFinale = ep.id === "e16-jacob-7";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4) }}
      className="relative shrink-0 w-[132px] sm:w-[150px] md:w-[168px] lg:w-[186px] snap-start group"
    >
      <button
        onClick={() => openDetail(ep.id)}
        className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e50914] rounded-lg"
        aria-label={`Open ${ep.title}, Season ${ep.season} Episode ${ep.episode}`}
      >
        <div className="relative aspect-[9/16] rounded-lg overflow-hidden bg-white/5 ring-1 ring-white/10 group-hover:ring-white/30 group-hover:scale-[1.04] transition-all duration-300 shadow-lg shadow-black/40">
          <Image
            src={ep.cover}
            alt={`${ep.title} poster`}
            fill
            loading="lazy"
            className="object-cover"
            sizes="(max-width: 640px) 40vw, 190px"
          />
          {/* top badges */}
          <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
            {ep.special && (
              <span className="bg-[#e50914] text-white text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded">
                Special
              </span>
            )}
            {isFinale && (
              <span className="bg-white text-black text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded">
                Finale
              </span>
            )}
            {showProgress && progress.completed && (
              <span className="bg-emerald-500 text-white text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <Check className="w-2.5 h-2.5" /> Watched
              </span>
            )}
          </div>
          {/* hover play */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
            <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-black rounded-full p-2.5">
              <Play className="w-4 h-4 fill-current" />
            </span>
          </div>
          {/* progress */}
          {showProgress && !progress.completed && (
            <div className="absolute bottom-0 inset-x-0 h-1 bg-white/25">
              <div className="h-full bg-[#e50914]" style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
      </button>
      <div className="mt-2 px-0.5">
        <p className="text-[13px] font-semibold text-white/90 truncate leading-tight">
          {ep.title}
        </p>
        <p className="text-[11px] text-white/45 mt-0.5 flex items-center gap-1">
          S{ep.season} E{ep.episode}
          {talkMoments(ep) > 0 && (
            <>
              <span className="text-white/25">·</span>
              <MessageCircle className="w-3 h-3 text-amber-400/80" />
              {talkMoments(ep)}
            </>
          )}
        </p>
      </div>
    </motion.div>
  );
}

export default function Row({
  title,
  subtitle,
  episodes: eps,
  id,
}: {
  title: string;
  subtitle?: string;
  episodes: Episode[];
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  if (!eps.length) return null;

  const scrollBy = (dir: 1 | -1) => {
    ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section id={id} className="relative py-5 group/row">
      <div className="gutter-x-contain">
        <div className="flex items-baseline justify-between mb-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white/95 tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs sm:text-sm text-white/50 mt-1">{subtitle}</p>}
          </div>
          {title.toLowerCase().startsWith("continue") && (
            <ContinueButton />
          )}
        </div>
      </div>

      <div className="relative">
        <div
          ref={ref}
          className="flex gap-3 sm:gap-4 overflow-x-auto scroll-smooth no-scrollbar track-x pb-2 snap-x snap-mandatory"
        >
          {eps.map((ep, i) => (
            <PosterCard key={ep.id} ep={ep} index={i} />
          ))}
        </div>
        {/* desktop arrows */}
        <button
          onClick={() => scrollBy(-1)}
          aria-label="Scroll left"
          className="hidden md:flex absolute left-2 top-[42%] -translate-y-1/2 z-10 bg-black/60 hover:bg-black/85 text-white rounded-full p-2 opacity-0 group-hover/row:opacity-100 transition-opacity"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={() => scrollBy(1)}
          aria-label="Scroll right"
          className="hidden md:flex absolute right-2 top-[42%] -translate-y-1/2 z-10 bg-black/60 hover:bg-black/85 text-white rounded-full p-2 opacity-0 group-hover/row:opacity-100 transition-opacity"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
}

function ContinueButton() {
  const openPlayer = useApp((s) => s.openPlayer);
  const progress = useApp((s) => s.progress);
  const mounted = useMounted();

  if (!mounted) return null;
  const entries = Object.entries(progress)
    .filter(([, v]) => !v.completed)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt);
  if (!entries.length) return null;

  return (
    <button
      onClick={() => openPlayer(entries[0][0])}
      className="text-xs text-white/60 hover:text-white flex items-center gap-1 transition-colors"
    >
      <Play className="w-3 h-3" /> Resume
    </button>
  );
}

/** Netflix-style "Coming Soon" teaser card */
export function ComingSoon({ title, cover, note }: { title: string; cover: string; note: string }) {
  return (
    <section className="py-5">
      <div className="gutter-x-contain mb-3">
        <h2 className="text-lg sm:text-xl font-bold text-white/95">Coming Soon</h2>
        <p className="text-xs sm:text-sm text-white/50 mt-1">The saga continues</p>
      </div>
      <div className="gutter-x-contain">
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="relative w-full aspect-[16/7] sm:aspect-[21/7] rounded-xl overflow-hidden ring-1 ring-white/10"
        >
          <Image src={cover} alt={`${title} teaser poster`} fill loading="lazy" className="object-cover object-center" sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <div className="absolute bottom-3 sm:bottom-5 left-4 sm:left-6 right-4">
            <span className="inline-flex items-center gap-1.5 bg-[#e50914] text-white text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 py-1 rounded mb-2">
              <Sparkles className="w-3 h-3" /> Coming Soon
            </span>
            <p className="font-display text-3xl sm:text-5xl text-white tracking-wide">{title.toUpperCase()}</p>
            <p className="text-xs sm:text-sm text-white/70 mt-1">{note}</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
