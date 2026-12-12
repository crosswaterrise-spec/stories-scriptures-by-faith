"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Play, RotateCcw, MessageCircle, BookOpen, Layers, ChevronRight } from "lucide-react";
import { useApp } from "@/lib/store";
import { getEpisode, episodesOfSeason, seasonInfo, talkMoments } from "@/lib/data";
import { useRefPopup } from "@/components/netflix/RefPopup";
import NavButtons from "@/components/netflix/NavButtons";

export default function DetailView({ episodeId }: { episodeId: string }) {
  const ep = getEpisode(episodeId);
  const openPlayer = useApp((s) => s.openPlayer);
  const openDetail = useApp((s) => s.openDetail);
  const progressMap = useApp((s) => s.progress);
  const progress = progressMap[episodeId];
  const { openKjv } = useRefPopup();

  if (!ep) return null;
  const season = seasonInfo(ep.season);
  const siblings = episodesOfSeason(ep.season);
  const pct = progress ? Math.round(((progress.reached + 1) / ep.scenes.length) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0a0a0f]"
    >
      <div className="relative w-full max-w-[1100px] mx-auto pb-16">
        {/* Back + Home navigation */}
        <NavButtons className="fixed top-4 left-4 z-20" />

        {/* Poster hero */}
        <div className="relative h-[58vh] min-h-[420px] w-full overflow-hidden">
          <Image
            src={ep.cover}
            alt={`${ep.title} poster`}
            fill
            priority
            className="object-cover object-top"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/45 to-black/30" />
          {ep.special && (
            <span className="absolute top-4 right-4 bg-[#e50914] text-white text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded">
              Special Episode
            </span>
          )}
        </div>

        <div className="px-[var(--gutter)] -mt-24 relative">
          <p className="eyebrow text-white/60 mb-2.5">
            S{ep.season} · {season?.name} · E{ep.episode}
          </p>
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.95] uppercase text-white">
            {ep.title}
          </h1>
          <p className="mt-3 text-sm text-white/60 font-medium">
            {ep.ref} · {ep.scenes.length} scenes
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openKjv(ep.verse)}
              title={`Read ${ep.verse} (KJV)`}
              aria-label={`Read ${ep.verse} in King James Version`}
              className="inline-flex items-center gap-1.5 text-xs text-white/80 bg-white/8 ring-1 ring-white/15 rounded-full px-3 py-1.5 cursor-pointer hover:bg-white/15 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#e50914]" /> {ep.verse}
            </button>
            {talkMoments(ep) > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-300/90 bg-amber-400/10 ring-1 ring-amber-300/25 rounded-full px-3 py-1.5">
                <MessageCircle className="w-3.5 h-3.5" /> {talkMoments(ep)} talk moments
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-white/80 bg-white/8 ring-1 ring-white/15 rounded-full px-3 py-1.5">
              <Layers className="w-3.5 h-3.5" /> {ep.arc}
            </span>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => openPlayer(ep.id)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold px-8 py-3.5 rounded-md transition-colors shadow-lg shadow-[#e50914]/25"
            >
              <Play className="w-5 h-5 fill-current" />
              {progress && !progress.completed
                ? `Resume · Scene ${progress.slide + 1}/${ep.scenes.length}`
                : "Play Episode"}
            </button>
            {progress && !progress.completed && progress.slide > 0 && (
              <button
                onClick={() => openPlayer(ep.id, 0)}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3.5 rounded-md transition-colors"
              >
                <RotateCcw className="w-4.5 h-4.5" /> Start Over
              </button>
            )}
          </div>

          {progress && !progress.completed && (
            <div className="mt-4 max-w-md">
              <div className="h-1 bg-white/15 rounded-full overflow-hidden">
                <div className="h-full bg-[#e50914]" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[11px] text-white/50 mt-1.5">{pct}% watched</p>
            </div>
          )}

          <p className="mt-6 t-body text-white/75 max-w-2xl">
            {ep.synopsis}
          </p>

          {/* Episode list */}
          <h2 className="mt-10 mb-4 text-xl font-bold text-white/95">Episodes · Season {ep.season} — {season?.name}</h2>
          <p className="text-xs text-white/45 -mt-2 mb-4">{season?.tagline}</p>
          <ul className="divide-y divide-white/8 rounded-xl overflow-hidden ring-1 ring-white/10">
            {siblings.map((sib) => {
              const p2 = progressMap[sib.id];
              const pct2 = p2 ? Math.round(((p2.reached + 1) / sib.scenes.length) * 100) : 0;
              return (
                <li key={sib.id}>
                  <button
                    onClick={() => openDetail(sib.id)}
                    className="w-full flex items-center gap-3 sm:gap-4 p-3 sm:p-4 text-left hover:bg-white/5 transition-colors"
                  >
                    <div className="relative w-[54px] aspect-[9/16] rounded-md overflow-hidden bg-white/5 shrink-0">
                      <Image src={sib.cover} alt="" fill loading="lazy" className="object-cover" sizes="60px" />
                      {p2 && !p2.completed && (
                        <div className="absolute bottom-0 inset-x-0 h-0.5 bg-white/25">
                          <div className="h-full bg-[#e50914]" style={{ width: `${pct2}%` }} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white/90 truncate">
                        E{sib.episode} · {sib.title}
                      </p>
                      <p className="text-[11px] text-white/45 mt-0.5 flex items-center gap-1.5">
                        {sib.scenes.length} scenes
                        {sib.special && <span className="text-[#e50914] font-bold">· SPECIAL</span>}
                        {p2?.completed && <span className="text-emerald-400">· Watched</span>}
                        {p2 && !p2.completed && <span className="text-[#e50914]">· {pct2}%</span>}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/30 shrink-0" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </motion.div>
  );
}
