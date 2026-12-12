"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import TopNav from "@/components/netflix/TopNav";
import Hero from "@/components/netflix/Hero";
import Row, { ComingSoon } from "@/components/netflix/Row";
import DetailView from "@/components/netflix/DetailView";
import Player from "@/components/netflix/Player";
import { RefProvider } from "@/components/netflix/RefPopup";
import { useApp } from "@/lib/store";
import { useMounted } from "@/lib/useMounted";
import {
  episodes, episodesOfSeason, seasons, data, totalSlides, TOTAL_EPISODES,
} from "@/lib/data";

function ContinueWatchingRow() {
  const mounted = useMounted();
  const progress = useApp((s) => s.progress);

  const inProgress = mounted
    ? episodes
        .filter((e) => {
          const p = progress[e.id];
          return p && !p.completed;
        })
        .sort((a, b) => (progress[b.id]?.updatedAt ?? 0) - (progress[a.id]?.updatedAt ?? 0))
    : [];

  if (!inProgress.length) return null;
  return <Row title="Continue Watching" episodes={inProgress} />;
}

function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#0a0a0f]">
      <div className="gutter-x-contain py-10">
        <p className="font-display text-2xl text-[#e50914] tracking-[0.08em]">STORIES &amp; SCRIPTURE</p>
        <p className="text-xs text-white/50 mt-2 leading-relaxed max-w-lg">
          <span className="font-semibold text-white/80">{data.series}</span> — a Bible study
          series on the heroes of Hebrews 11.{" "}
          {TOTAL_EPISODES} episodes across {seasons.length} seasons, {totalSlides} study scenes.
          Best experienced together: read the story, pause at the amber discussion moments, and talk it through.
        </p>
        <p className="inline-flex items-center gap-1.5 text-[11px] text-amber-300/70 mt-3">
          <MessageCircle className="w-3.5 h-3.5" />
          &ldquo;By faith, being dead, yet speaketh.&rdquo; — Hebrews 11:4
        </p>
      </div>
    </footer>
  );
}

export default function Page() {
  const view = useApp((s) => s.view);
  const mounted = useMounted();

  // lock body scroll while detail/player overlays are open (external system: document)
  useEffect(() => {
    if (view.name === "home") {
      document.body.style.overflow = "";
    } else {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [view.name]);

  return (
    <RefProvider>
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] text-white antialiased">
      {mounted && view.name !== "player" && <TopNav />}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {mounted && view.name === "home" && (
            <motion.div key="home" exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <Hero />
              <div className="relative z-10 space-y-1 pt-2 pb-10">
                <ContinueWatchingRow />
                <Row
                  id="season-1"
                  title={`Season 1 · ${seasons[0].name}`}
                  subtitle={seasons[0].tagline}
                  episodes={episodesOfSeason(1)}
                />
                <Row
                  id="season-2"
                  title={`Season 2 · ${seasons[1].name}`}
                  subtitle={seasons[1].tagline}
                  episodes={episodesOfSeason(2)}
                />
                <Row
                  id="season-3"
                  title={`Season 3 · ${seasons[2].name}`}
                  subtitle={seasons[2].tagline}
                  episodes={episodesOfSeason(3)}
                />
                <ComingSoon
                  title={data.comingSoon.title}
                  cover={data.comingSoon.cover}
                  note={data.comingSoon.note}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {mounted && view.name === "detail" && view.episodeId && (
            <DetailView key={`detail-${view.episodeId}`} episodeId={view.episodeId} />
          )}
          {mounted && view.name === "player" && view.episodeId && (
            <Player key={`player-${view.episodeId}`} episodeId={view.episodeId} />
          )}
        </AnimatePresence>
      </main>

      {view.name === "home" && <Footer />}
    </div>
    </RefProvider>
  );
}
