"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Play, Info, Layers } from "lucide-react";
import { useApp } from "@/lib/store";
import { episodes, totalSlides, seasons } from "@/lib/data";
import { useMounted } from "@/lib/useMounted";

/**
 * Series title screen — a 4×4 mosaic of all 16 episode covers (mirroring the
 * creator's own "By Faith — Season 1" collage art) with the series wordmark
 * and primary actions over a cinematic scrim.
 * Portrait-first: on phones the mosaic fills the hero and the title overlays
 * its lower third; desktop keeps the same single source, widened to 8×2.
 */
export default function Hero() {
  const openPlayer = useApp((s) => s.openPlayer);
  const openDetail = useApp((s) => s.openDetail);
  const mounted = useMounted();
  const featured = episodes[0];
  const progress = useApp((s) => s.progress[featured.id]);
  const started = mounted && !!progress && progress.slide > 0 && !progress.completed;

  return (
    <section className="relative w-full overflow-hidden h-[70vh] min-h-[520px] sm:h-[86vh]">
      {/* ---- collage mosaic: all 16 episode covers ---- */}
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        <div className="grid h-full w-full grid-cols-4 grid-rows-4 sm:grid-cols-8 sm:grid-rows-2 gap-[3px] kenburns">
          {episodes.map((ep, i) => (
            <div key={ep.id} className="group relative overflow-hidden bg-[#121218]">
              <Image
                src={ep.cover}
                alt=""
                fill
                priority={i < 4}
                loading={i < 4 ? "eager" : "lazy"}
                className="object-cover object-top sm:object-center opacity-70 saturate-[0.55] transition-[opacity,filter,transform] duration-500 group-hover:opacity-100 group-hover:saturate-[1.2] group-hover:scale-[1.06]"
                sizes="(max-width: 640px) 25vw, 13vw"
              />
            </div>
          ))}
        </div>
        {/* scrims: legibility for nav (top) + title (bottom) */}
        <div className="absolute inset-0 bg-[#0a0a0f]/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/65 to-transparent" />
        {/* soft red ambient, bottom-left where the wordmark sits */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-tr from-[#e50914]/12 via-transparent to-transparent" />
      </div>

      {/* ---- title block ---- */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="absolute bottom-0 inset-x-0 gutter-x pb-10 sm:pb-16 pt-14 max-w-[1400px] mx-auto"
      >
        <p className="text-[11px] sm:text-xs uppercase tracking-[0.35em] text-[#e50914] font-semibold mb-2.5 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
          A Stories &amp; Scripture Original Series
        </p>
        <h1 className="font-display text-[clamp(3.75rem,15vw,9rem)] leading-[0.9] tracking-[0.06em] text-[#e50914] [text-shadow:0_4px_28px_rgba(0,0,0,0.65)] select-none">
          BY FAITH
        </h1>
        <p className="mt-2 sm:mt-3 text-sm sm:text-base text-white/85 font-medium [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">
          {seasons.length} seasons · {episodes.length} episodes · Abel → Jacob
        </p>
        <p className="mt-2.5 max-w-xl text-sm sm:text-[15px] text-white/70 leading-relaxed line-clamp-3 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">
          Sixteen heroes. One saga. Read the stories, pause at the amber talk
          moments, and wrestle with the questions together.
        </p>

        <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-3">
          <button
            onClick={() => openPlayer(featured.id)}
            className="flex items-center gap-2 bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold px-6 py-3 rounded-md transition-colors shadow-lg shadow-[#e50914]/25"
          >
            <Play className="w-5 h-5 fill-current" />
            {started ? `Resume · Scene ${progress!.slide + 1}` : "Play S1 E1"}
          </button>
          <button
            onClick={() => openDetail(featured.id)}
            className="flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur text-white font-medium px-6 py-3 rounded-md transition-colors"
          >
            <Info className="w-5 h-5" />
            More Info
          </button>
          <span className="hidden md:flex items-center gap-4 text-xs text-white/50 ml-2">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> {episodes.length} covers · {totalSlides} scenes
            </span>
          </span>
        </div>
      </motion.div>
    </section>
  );
}
