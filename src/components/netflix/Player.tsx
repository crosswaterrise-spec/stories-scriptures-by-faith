"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X, ChevronLeft, ChevronRight, MessageCircle, Layers, Play, RotateCcw, List, Check,
  BookOpen, Pause,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { getEpisode, episodesOfSeason, nextEpisode, heroStill } from "@/lib/data";
import { findInlineRefs } from "@/lib/kjv";
import { useRefPopup } from "@/components/netflix/RefPopup";
import NavButtons from "@/components/netflix/NavButtons";
import type { Episode, Scene, SceneBlock } from "@/lib/types";

/* ---------- scene text prep ---------- */

const isTalk = (k: Scene["kind"]) => k === "discussion" || k === "reflection";

function sceneParts(scene: Scene, ep: Episode) {
  let blocks: SceneBlock[] = scene.blocks;
  const talkScene =
    scene.kind === "discussion" || scene.kind === "reflection" || scene.kind === "upnext";
  if (scene.kind === "title") {
    blocks = blocks.filter(
      (b) =>
        b.t.toLowerCase() !== ep.title.toLowerCase() &&
        !/^(by faith(\s+series)?|special episode[:,]?.*)$/i.test(b.t)
    );
  }
  const refs = blocks.filter((b) => b.ref);
  const questions = talkScene ? blocks.filter((b) => b.q) : [];
  const hero = blocks.filter((b) => b.hero);
  const context = talkScene
    ? blocks.filter((b) => !b.ref && !b.q && !b.hero)
    : blocks.filter((b) => !b.ref && !b.hero);
  return { refs, questions, context, hero, talkScene };
}

/* ---------- inline scripture citations ---------- */

/** Render narrative text with its scripture citations as tappable links. */
function renderInline(
  text: string,
  openKjv: (ref: string) => void
): React.ReactNode {
  const refs = findInlineRefs(text);
  if (!refs.length) return text;
  const nodes: React.ReactNode[] = [];
  let pos = 0;
  let key = 0;
  for (const m of refs) {
    const i = text.indexOf(m.raw, pos);
    if (i < 0) continue;
    if (i > pos) nodes.push(text.slice(pos, i));
    nodes.push(
      <button
        key={key++}
        type="button"
        className="verse-link"
        onClick={() => openKjv(m.norm)}
        aria-label={`Read ${m.norm} in KJV`}
        title={`Read ${m.norm} (KJV)`}
      >
        {m.raw}
      </button>
    );
    pos = i + m.raw.length;
  }
  if (pos < text.length) nodes.push(text.slice(pos));
  return nodes;
}

/* ---------- scene body (typography-driven) ---------- */

function SceneBody({ scene, ep }: { scene: Scene; ep: Episode }) {
  const { refs, questions, context, hero } = sceneParts(scene, ep);
  const { openKjv, openPp } = useRefPopup();
  const talk = isTalk(scene.kind);
  const talkTone = scene.kind === "reflection" ? "red" : "amber";

  const renderRefChips = (tone: "plain" | "amber" | "red") =>
    refs.length ? (
      <div className="flex flex-wrap gap-2">
        {refs.map((r, i) => (
          <button
            key={i}
            type="button"
            onClick={() => openKjv(r.t)}
            title={`Read ${r.t} (KJV)`}
            aria-label={`Read ${r.t} in King James Version`}
            className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-3 py-1.5 ring-1 cursor-pointer transition-colors ${
              tone === "amber"
                ? "text-amber-200 bg-amber-400/10 ring-amber-300/30 hover:bg-amber-400/20"
                : tone === "red"
                ? "text-rose-200 bg-rose-400/10 ring-rose-300/30 hover:bg-rose-400/20"
                : "text-white/80 bg-white/8 ring-white/15 hover:bg-white/15"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            {r.t}
          </button>
        ))}
      </div>
    ) : null;

  switch (scene.kind) {
    case "title": {
      const quote = context.find((b) => !b.b);
      return (
        <div className="flex flex-col justify-center gap-5 py-14">
          <p className="eyebrow text-[#e50914]">A Stories &amp; Scripture Original</p>
          <h1 className="font-display t-display text-white uppercase">
            {ep.title}
          </h1>
          <div className="flex items-center gap-2 text-xs text-white/60 font-medium">
            <span className="bg-[#e50914] text-white font-bold px-2 py-0.5 rounded">
              S{ep.season} E{ep.episode}
            </span>
            <button
              type="button"
              onClick={() => openKjv(ep.ref)}
              title={`Read ${ep.ref} (KJV)`}
              aria-label={`Read ${ep.ref} in King James Version`}
              className="verse-link"
            >
              {ep.ref}
            </button>
          </div>
          {quote && (
            <blockquote className="border-l-2 border-[#e50914] pl-4 sm:pl-5 max-w-xl">
              <p className="t-verse text-white/90 font-light">{renderInline(quote.t, openKjv)}</p>
              <cite className="not-italic block mt-3">
                <button
                  type="button"
                  onClick={() => openKjv(refs[0]?.t ?? ep.verse)}
                  title={`Read ${refs[0]?.t ?? ep.verse} (KJV)`}
                  className="eyebrow text-white/50 verse-link"
                  aria-label={`Read ${refs[0]?.t ?? ep.verse} in King James Version`}
                >
                  {refs[0]?.t ?? ep.verse}
                </button>
              </cite>
            </blockquote>
          )}
        </div>
      );
    }

    case "verse": {
      const text = context.map((b) => b.t).join(" ");
      return (
        <div className="flex flex-col justify-center items-start gap-6 py-16 max-w-2xl mx-auto">
          <span className="font-display text-7xl sm:text-8xl leading-none text-[#e50914] select-none">
            &ldquo;
          </span>
          <p className="t-verse text-white/90 font-light -mt-4">{text}</p>
          <button
            type="button"
            onClick={() => openKjv(refs[0]?.t ?? scene.label ?? ep.verse)}
            title={`Read ${refs[0]?.t ?? scene.label ?? ep.verse} (KJV)`}
            aria-label="Read this passage in King James Version"
            className="eyebrow text-white/50 verse-link"
          >
            {refs[0]?.t ?? scene.label ?? ep.verse}
          </button>
        </div>
      );
    }

    case "discussion":
    case "reflection":
    case "upnext":
    case "story":
    default: {
      return (
        <div className={`flex flex-col gap-5 py-10 ${talk ? "max-w-3xl" : "max-w-2xl"}`}>
          {/* (the scene label lives in the pinned chapter header at the top of the player) */}

          {/* kind chip for talk scenes */}
          {talk && (
            <span
              className={`inline-flex items-center gap-1.5 self-start text-[11px] font-bold uppercase tracking-widest px-2.5 py-1 rounded ${
                talkTone === "amber"
                  ? "bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/30"
                  : "bg-[#e50914]/15 text-rose-200 ring-1 ring-[#e50914]/40"
              }`}
            >
              {talkTone === "amber" ? (
                <MessageCircle className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
              {scene.kind === "reflection" ? "Reflection" : "Discussion"}
            </span>
          )}

          {renderRefChips(talk ? (talkTone as "amber" | "red") : "plain")}

          {/* context paragraphs — staggered reveal.
              Blocks carrying a Patriarchs and Prophets citation render as
              styled quotations; runs quoting the same paragraph merge into
              one flowing quotation; everything else stays neutral. */}
          <div className="flex flex-col gap-4">
            {(() => {
              type Run =
                | { type: "pp"; key: string; texts: string[]; refs: string[]; ch: number; chTitle: string }
                | { type: "plain"; b: SceneBlock };
              const runs: Run[] = [];
              for (const b of context) {
                if (b.pp) {
                  const key = b.pp.refs.join(",");
                  const last = runs[runs.length - 1];
                  if (last && last.type === "pp" && last.key === key) {
                    last.texts.push(b.t);
                  } else {
                    runs.push({
                      type: "pp", key, texts: [b.t],
                      refs: b.pp.refs, ch: b.pp.ch, chTitle: b.pp.chTitle,
                    });
                  }
                } else {
                  runs.push({ type: "plain", b });
                }
              }
              return runs.map((run, i) =>
                run.type === "pp" ? (
                  <motion.blockquote
                    key={i}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.08 + i * 0.09, ease: "easeOut" }}
                    className="relative rounded-lg border-l-[3px] border-amber-300/70 bg-amber-400/[0.05] ring-1 ring-amber-300/20 pl-10 sm:pl-11 pr-4 sm:pr-6 py-5"
                  >
                    <span
                      aria-hidden
                      className="font-quote absolute left-3 top-2 text-[3.2rem] leading-none text-amber-300/30 select-none"
                    >
                      &ldquo;
                    </span>
                    <p className="font-quote italic text-[1.02rem] sm:text-[1.08rem] leading-[1.75] text-white/90">
                      {renderInline(run.texts.join(" "), openKjv)}
                    </p>
                    <footer className="mt-4 flex items-center gap-2.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openPp(run.refs)}
                        className="pp-link group inline-flex items-center gap-2"
                        title="Show the source paragraph from Patriarchs and Prophets"
                        aria-label="Show the source paragraph from Patriarchs and Prophets"
                      >
                        <span className="eyebrow text-amber-200/90">Patriarchs and Prophets</span>
                        <span className="text-[11px] font-bold tracking-wider text-amber-200 rounded-md bg-amber-300/10 ring-1 ring-amber-300/25 px-1.5 py-0.5">
                          {run.refs.join(", ")}
                        </span>
                        <BookOpen className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                      </button>
                      <span className="eyebrow text-white/25">Ellen G. White</span>
                    </footer>
                  </motion.blockquote>
                ) : (
                  <motion.p
                    key={i}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.08 + i * 0.09, ease: "easeOut" }}
                    className={`t-scene text-white/85 ${
                      run.b.big ? "font-semibold text-white/95 text-lg sm:text-xl leading-snug" : ""
                    }`}
                  >
                    {renderInline(run.b.t, openKjv)}
                  </motion.p>
                )
              );
            })()}
          </div>

          {/* hero pull-quote — the episode's signature line from the Writings,
              set large, no box: just the mark and the rule. Sits between the
              narrative and the questions as the emotional anchor. */}
          {hero.length > 0 && (
            <div className="flex flex-col gap-4 my-2">
              {hero.map((h, i) => (
                <motion.blockquote
                  key={`hero-${i}`}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
                  className="relative border-l-[3px] border-amber-300/80 pl-9 sm:pl-11 pr-2 sm:pr-6 py-3"
                >
                  <span
                    aria-hidden
                    className="font-quote absolute left-2 sm:left-2.5 -top-5 text-[3.8rem] sm:text-[4.6rem] leading-none text-amber-300/25 select-none"
                  >
                    &ldquo;
                  </span>
                  <p className="t-hero font-quote italic text-amber-100">
                    {renderInline(h.t, openKjv)}
                  </p>
                  {h.pp && (
                    <footer className="mt-4 flex items-center gap-2.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openPp(h.pp!.refs)}
                        className="pp-link group inline-flex items-center gap-2"
                        title="Show the source paragraph from Patriarchs and Prophets"
                        aria-label="Show the source paragraph from Patriarchs and Prophets"
                      >
                        <span className="eyebrow text-amber-200/90">Patriarchs and Prophets</span>
                        <span className="text-[11px] font-bold tracking-wider text-amber-200 rounded-md bg-amber-300/10 ring-1 ring-amber-300/25 px-1.5 py-0.5">
                          {h.pp.refs.join(", ")}
                        </span>
                        <BookOpen className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                      </button>
                      <span className="eyebrow text-white/25">Ellen G. White</span>
                    </footer>
                  )}
                </motion.blockquote>
              ))}
            </div>
          )}

          {/* questions */}
          {questions.length > 0 && (
            <div
              className={`flex flex-col gap-4 mt-2 rounded-xl p-5 ring-1 ${
                talkTone === "amber"
                  ? "bg-amber-400/[0.07] ring-amber-300/25"
                  : talkTone === "red"
                  ? "bg-[#e50914]/[0.07] ring-[#e50914]/30"
                  : "bg-white/[0.04] ring-white/15"
              }`}
            >
              {questions.map((q, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.16 + i * 0.1, ease: "easeOut" }}
                  className="flex items-start gap-3"
                >
                  <span
                    className={`font-display text-2xl leading-none mt-0.5 shrink-0 ${
                      talkTone === "amber" ? "text-amber-300" : talkTone === "red" ? "text-[#e50914]" : "text-white/60"
                    }`}
                  >
                    Q{i + 1}
                  </span>
                  <p
                    className={`t-q font-semibold ${
                      talkTone === "amber" ? "text-amber-100" : talkTone === "red" ? "text-white" : "text-white/90"
                    }`}
                  >
                    {q.t}
                  </p>
                </motion.div>
              ))}
            </div>
          )}

          {talk && (
            <p className="text-xs text-white/40 flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5" />
              Pause here — read it aloud, then talk it through together.
            </p>
          )}
        </div>
      );
    }
  }
}

/* ---------- scene frame (art + ambient + scroll) ---------- */

function SceneView({ scene, ep }: { scene: Scene; ep: Episode }) {
  const talk = isTalk(scene.kind);
  const talkTone = scene.kind === "reflection" ? "red" : "amber";
  const art = scene.art;
  const artKind = scene.artKind;
  /* flashback grading — backstories read as the "before the story" world */
  const isBackstory = !!scene.label && /^back\s?stor/i.test(scene.label);

  const ambientStyle =
    talk && talkTone === "amber"
      ? { background: "radial-gradient(1100px 560px at 85% -8%, rgba(245,158,11,0.10), transparent 60%)" }
      : talk && talkTone === "red"
      ? { background: "radial-gradient(1100px 560px at 85% -8%, rgba(229,9,20,0.12), transparent 60%)" }
      : { background: "radial-gradient(1000px 520px at 12% -6%, rgba(229,9,20,0.07), transparent 55%)" };

  /* full-bleed background art (bg / wide / accent) */
  if (art && (artKind === "bg" || artKind === "wide" || artKind === "accent")) {
    return (
      <div className="relative h-full" style={ambientStyle}>
        <div className="absolute inset-0">
          <Image
            src={art}
            alt=""
            fill
            priority
            className={`object-cover kenburns ${isBackstory ? "grayscale-[30%] sepia-[22%]" : ""}`}
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f]/70 via-[#0a0a0f]/55 to-[#0a0a0f] sm:via-[#0a0a0f]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0f]/60 to-transparent" />
        </div>
        {/* cinematic overlays — vignette + film grain */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(130% 100% at 50% 38%, transparent 52%, rgba(0,0,0,0.5) 100%)" }}
        />
        <div aria-hidden className="absolute inset-0 pointer-events-none grain-overlay" />
        <div className="relative h-full overflow-y-auto slim-scroll">
          <div className="min-h-full flex flex-col justify-end">
            <div className="px-[var(--gutter)] pb-10 pt-[30vh]">
              <SceneBody scene={scene} ep={ep} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* portrait strip art: top panel on phones, left column on desktop */
  if (art && artKind === "strip") {
    return (
      <div
        className="h-full overflow-y-auto sm:overflow-hidden sm:grid sm:grid-cols-[36%_1fr]"
        style={ambientStyle}
      >
        <div className="relative h-[36vh] sm:h-full shrink-0">
          <Image
            src={art}
            alt=""
            fill
            priority
            className={`object-cover object-top sm:object-center kenburns ${isBackstory ? "grayscale-[30%] sepia-[22%]" : ""}`}
            sizes="(max-width: 640px) 100vw, 36vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-[#0a0a0f] sm:to-transparent" />
          <div className="hidden sm:block absolute inset-y-0 right-0 w-24 bg-gradient-to-r from-transparent to-[#0a0a0f]" />
          <div aria-hidden className="absolute inset-0 pointer-events-none grain-overlay" />
        </div>
        <div className="sm:overflow-y-auto slim-scroll sm:h-full sm:flex sm:flex-col">
          <div className="px-[var(--gutter)] pb-12 pt-6 sm:pt-14 scene-pad-r sm:my-auto">
            <SceneBody scene={scene} ep={ep} />
          </div>
        </div>
      </div>
    );
  }

  /* typographic scene — no art */
  const ghost = (scene.label ?? scene.kind).toUpperCase();
  return (
    <div className="relative h-full overflow-hidden" style={ambientStyle}>
      <span
        aria-hidden
        className="font-display absolute top-[30%] right-2 text-[20vw] leading-none text-white/[0.04] select-none whitespace-nowrap"
      >
        {ghost}
      </span>
      <div aria-hidden className="absolute inset-0 pointer-events-none grain-overlay" />
      <div className="relative h-full overflow-y-auto slim-scroll">
        <div className="min-h-full flex flex-col justify-center">
          <div className="px-[var(--gutter)] py-12 w-full">
            <SceneBody scene={scene} ep={ep} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- ambient backdrop for title cards ---------- */

function TitleAmbient({ ep }: { ep: Episode }) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <Image
        src={heroStill(ep)}
        alt=""
        fill
        className="object-cover opacity-[0.14] blur-[2px] scale-105"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/80 to-[#0a0a0f]/60" />
    </div>
  );
}

/* ---------- player ---------- */

export default function Player({ episodeId }: { episodeId: string }) {
  const ep = getEpisode(episodeId);
  const back = useApp((s) => s.back);
  const openPlayer = useApp((s) => s.openPlayer);
  const goHome = useApp((s) => s.goHome);
  const setSlide = useApp((s) => s.setSlide);
  const pickerOpen = useApp((s) => s.pickerOpen);
  const setPickerOpen = useApp((s) => s.setPickerOpen);
  const progressMap = useApp((s) => s.progress);

  const total = ep?.scenes.length ?? 0;
  // Player only mounts post-hydration (gated in page.tsx), so reading
  // persisted progress in the initializer is safe.
  const [idx, setIdx] = useState(() => {
    if (!ep) return 0;
    const p = useApp.getState().progress[ep.id];
    return Math.min(p?.slide ?? 0, total - 1);
  });
  const [dir, setDir] = useState(1);
  const [finished, setFinished] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const touchX = useRef<number | null>(null);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // stable refs for the keyboard handler (assigned every render, below)
  const goNextRef = useRef<() => void>(() => {});
  const goPrevRef = useRef<() => void>(() => {});
  const backRef = useRef<() => void>(() => {});

  // keyboard navigation (external system: window)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        goNextRef.current();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrevRef.current();
      }
      if (e.key === "Escape") backRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // preload neighboring scene art (external system: browser cache)
  useEffect(() => {
    if (!ep) return;
    const arts = [ep.scenes[idx + 1]?.art, ep.scenes[idx - 1]?.art].filter(Boolean) as string[];
    arts.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [idx, ep]);

  // navigation handlers (plain consts — safe to reference from the effect below)
  const armBanner = (n: number) => {
    if (!ep) return;
    const kind = ep.scenes[n]?.kind;
    const talk = kind === "discussion" || kind === "reflection";
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    setShowBanner(talk);
    if (talk) {
      bannerTimer.current = setTimeout(() => setShowBanner(false), 6000);
    }
  };

  const goTo = (n: number) => {
    if (!ep) return;
    if (n < 0 || n >= total) return;
    setDir(n > idx ? 1 : -1);
    setIdx(n);
    setSlide(ep.id, n, total);
    armBanner(n);
  };

  const goNext = () => {
    if (!ep) return;
    if (idx + 1 < total) goTo(idx + 1);
    else setFinished(true);
  };

  const goPrev = () => {
    if (finished) {
      setFinished(false);
      return;
    }
    if (idx > 0) goTo(idx - 1);
  };

  // keep latest handlers reachable from the keyboard listener
  useEffect(() => {
    goNextRef.current = goNext;
    goPrevRef.current = goPrev;
    backRef.current = back;
  });

  if (!ep) return null;

  const scene = ep.scenes[idx];
  const kind = scene?.kind;
  const talkNow = kind === "discussion" || kind === "reflection";
  const next = nextEpisode(ep.id);
  const seasonEps = episodesOfSeason(ep.season);
  const bannerText =
    kind === "reflection" ? "Reflection moment — pause & pray" : "Discussion moment — pause & talk";
  /* chapter heading shown pinned at the top of the player for every scene */
  const chapterLabel =
    kind === "title" ? "Title Card"
    : scene?.label ? scene.label
    : kind === "verse" ? "Scripture"
    : kind === "upnext" ? "Up Next"
    : "Story";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-[#0a0a0f] flex flex-col"
      role="dialog"
      aria-label={`Playing ${ep.title}`}
    >
      {/* Top: segmented progress */}
      <div className="absolute top-0 inset-x-0 z-30 bg-gradient-to-b from-black/90 via-black/60 to-transparent pb-10 pointer-events-none pt-[var(--safe-t)]">
        <div className="flex items-center gap-3 px-[var(--gutter)] pt-3 pointer-events-auto">
          <NavButtons compact />
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm text-white/80 font-medium truncate">
              S{ep.season} E{ep.episode} · {ep.title}
              {ep.special && <span className="text-[#e50914] font-bold"> · SPECIAL</span>}
            </p>
          </div>
          <button
            onClick={() => setPickerOpen(!pickerOpen)}
            className="flex items-center gap-1.5 bg-black/50 hover:bg-black/80 text-white text-xs font-medium px-3 py-2 rounded-full transition-colors"
          >
            <List className="w-4 h-4" /> Episodes
          </button>
        </div>
        {/* scene segments */}
        <div className="flex gap-1 px-[var(--gutter)] mt-3 pointer-events-auto">
          {ep.scenes.map((s, i) => {
            const disc = s.kind === "discussion" || s.kind === "reflection";
            return (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Go to scene ${i + 1}`}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  i < idx ? (disc ? "bg-amber-400" : "bg-[#e50914]")
                  : i === idx ? (disc ? "bg-amber-300" : "bg-white")
                  : disc ? "bg-amber-400/30" : "bg-white/25"
                } hover:opacity-100`}
              />
            );
          })}
        </div>
        {/* pinned chapter header — the scene's title always sits here, at the top */}
        <div className="flex items-center gap-2.5 px-[var(--gutter)] mt-2.5">
          <span
            className={`h-4 w-[3px] rounded-full ${
              kind === "discussion" ? "bg-amber-400" : "bg-[#e50914]"
            }`}
          />
          <p className="font-display text-[15px] sm:text-base tracking-[0.16em] uppercase text-white/90 [text-shadow:0_2px_10px_rgba(0,0,0,0.9)] truncate">
            {chapterLabel}
          </p>
        </div>
      </div>

      {/* Scene stage */}
      <div
        className="relative flex-1 min-h-0 select-none mt-[6rem]"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 48) {
            if (dx < 0) goNext(); else goPrev();
          }
          touchX.current = null;
        }}
      >
        {scene?.kind === "title" && <TitleAmbient ep={ep} />}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={`${ep.id}-${idx}`}
            initial={{ opacity: 0, x: dir * 120 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -120 }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="absolute inset-0"
          >
            {scene && <SceneView scene={scene} ep={ep} />}
          </motion.div>
        </AnimatePresence>

        {/* compact edge buttons — full-height tap bands would cover tappable
            verse chips and quotation attributions in typographic scenes */}
        <button
          aria-label="Previous scene"
          onClick={goPrev}
          disabled={idx === 0 && !finished}
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 bg-black/50 hover:bg-black/80 disabled:opacity-0 disabled:pointer-events-none text-white rounded-full p-3 transition-all opacity-90 hover:opacity-100 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          aria-label="Next scene"
          onClick={goNext}
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 bg-black/50 hover:bg-black/80 text-white rounded-full p-3 transition-all opacity-90 hover:opacity-100 flex items-center justify-center"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Talk banner */}
      <AnimatePresence>
        {showBanner && talkNow && !finished && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute bottom-28 sm:bottom-32 inset-x-0 z-20 flex justify-center px-4 pointer-events-none"
          >
            <div
              className={`pointer-events-auto flex items-center gap-2.5 backdrop-blur-md text-xs sm:text-sm font-medium px-4 py-2.5 rounded-full max-w-[92%] ring-1 ${
                kind === "reflection"
                  ? "bg-[#e50914]/15 ring-[#e50914]/40 text-rose-200"
                  : "bg-amber-400/15 ring-amber-300/40 text-amber-200"
              }`}
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{bannerText}</span>
              <button
                onClick={() => setShowBanner(false)}
                className="ml-1 opacity-70 hover:opacity-100 shrink-0"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom controls */}
      <div
        className="relative z-20 pt-3 px-[var(--gutter)] bg-gradient-to-t from-black via-black/90 to-transparent"
        style={{ paddingBottom: "max(var(--safe-b), 0.75rem)" }}
      >
        <div className="max-w-[1100px] mx-auto flex items-center justify-between gap-4">
          <button
            onClick={goPrev}
            disabled={idx === 0 && !finished}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed text-white text-sm font-medium px-4 sm:px-5 py-3 rounded-full transition-colors min-h-[44px]"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>

          <div className="text-center">
            {finished ? (
              <p className="text-sm text-white/85 font-semibold">Episode complete</p>
            ) : (
              <p className="text-sm text-white/85 font-semibold">
                Scene {idx + 1} <span className="text-white/40">of {total}</span>
              </p>
            )}
          </div>

          {finished ? (
            <div className="flex gap-2">
              <button
                onClick={() => { goTo(0); setFinished(false); }}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-sm font-medium px-4 py-3 rounded-full transition-colors"
              >
                <RotateCcw className="w-4 h-4" /> Restart
              </button>
              {next && (
                <button
                  onClick={() => { openPlayer(next.id, 0); }}
                  className="flex items-center gap-1.5 bg-[#e50914] hover:bg-[#f6121d] text-white text-sm font-semibold px-4 sm:px-5 py-3 rounded-full transition-colors"
                >
                  Next Ep <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={goNext}
              className="flex items-center gap-1.5 bg-[#e50914] hover:bg-[#f6121d] text-white text-sm font-semibold px-5 sm:px-6 py-3 rounded-full transition-colors shadow-lg shadow-[#e50914]/25 min-h-[44px]"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Finale overlay */}
      <AnimatePresence>
        {finished && !next && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-center justify-center px-6"
          >
            <div className="text-center max-w-sm">
              <p className="font-display text-5xl sm:text-6xl text-white tracking-wide mb-3">
                SAGA COMPLETE
              </p>
              <p className="text-sm text-white/70 leading-relaxed">
                You&apos;ve walked through all 16 heroes of Hebrews 11 — from Abel to Jacob.
                &ldquo;By faith, being dead, yet speaketh.&rdquo;
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <button
                  onClick={goHome}
                  className="flex items-center justify-center gap-2 bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold px-6 py-3 rounded-md transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" /> Back to Browse
                </button>
                <button
                  onClick={() => { openPlayer(episodesOfSeason(1)[0].id, 0); }}
                  className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3 rounded-md transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Watch Again from Abel
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Episode picker sheet */}
      <AnimatePresence>
        {pickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 bg-black/70 backdrop-blur-sm"
            onClick={() => setPickerOpen(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-0 inset-x-0 bg-[#121218] rounded-t-2xl max-h-[72vh] overflow-hidden flex flex-col"
            >
              <div className="p-4 pb-2 flex items-center justify-between hairline-b">
                <div>
                  <h3 className="text-base font-bold text-white/95">Season {ep.season} · {seasonEps.length} episodes</h3>
                  <p className="text-[11px] text-white/45 mt-0.5 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> amber bars = talk moments
                  </p>
                </div>
                <button onClick={() => setPickerOpen(false)} aria-label="Close" className="bg-white/10 hover:bg-white/20 rounded-full p-2 text-white transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="overflow-y-auto p-3 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3">
                {seasonEps.map((sib) => {
                  const p = progressMap[sib.id];
                  const pct = p ? Math.round(((p.reached + 1) / sib.scenes.length) * 100) : 0;
                  const active = sib.id === ep.id;
                  return (
                    <button
                      key={sib.id}
                      onClick={() => { if (!active) openPlayer(sib.id, 0); }}
                      className={`relative aspect-[9/16] rounded-lg overflow-hidden ring-2 transition-all ${
                        active ? "ring-[#e50914]" : "ring-white/10 hover:ring-white/40"
                      }`}
                      aria-label={`Play ${sib.title}`}
                    >
                      <Image src={sib.cover} alt="" fill loading="lazy" className="object-cover" sizes="140px" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      <span className="absolute top-1.5 left-1.5 text-[10px] font-bold text-white bg-black/55 px-1.5 py-0.5 rounded">
                        E{sib.episode}
                      </span>
                      {p?.completed && (
                        <span className="absolute top-1.5 right-1.5 bg-emerald-500 rounded-full p-0.5">
                          <Check className="w-2.5 h-2.5 text-white" />
                        </span>
                      )}
                      {p && !p.completed && (
                        <div className="absolute bottom-0 inset-x-0 h-1 bg-white/25">
                          <div className="h-full bg-[#e50914]" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
