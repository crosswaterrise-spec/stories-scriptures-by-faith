"use client";

/**
 * Reference popups for the BY FAITH player:
 *  - scripture: tap a verse reference (chip or inline citation) and the
 *    passage opens in the King James Version, read from /kjv.json
 *  - quotation: tap the Patriarchs and Prophets attribution on an EGW
 *    quotation and the full source paragraph opens, read from /pp.json
 *
 * RefProvider is mounted once around the whole app shell (page.tsx).
 */

import * as React from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { BookOpen, Feather } from "lucide-react";
import {
  loadKjv, loadPp, parseVerseRef, refTitle, collectVerses, type VerseRef,
  type KjvData, type PpData,
} from "@/lib/kjv";

/* ---------------- context ---------------- */

interface RefPopupApi {
  /** open the KJV popup for a reference string ("Gen 4: 1-3") */
  openKjv: (ref: string) => void;
  /** open the Patriarchs and Prophets popup for paragraph refs (["71.3"]) */
  openPp: (refs: string[]) => void;
}

const RefCtx = React.createContext<RefPopupApi | null>(null);

export function useRefPopup(): RefPopupApi {
  const ctx = React.useContext(RefCtx);
  if (!ctx) throw new Error("useRefPopup must be used inside <RefProvider>");
  return ctx;
}

/* ---------------- provider + dialog ---------------- */

type OpenState =
  | { kind: "closed" }
  | { kind: "kjv"; ref: string }
  | { kind: "pp"; refs: string[] };

export function RefProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<OpenState>({ kind: "closed" });

  const api = React.useMemo<RefPopupApi>(
    () => ({
      openKjv: (ref) => setState({ kind: "kjv", ref }),
      openPp: (refs) => setState({ kind: "pp", refs }),
    }),
    []
  );

  const open = state.kind !== "closed";

  // Escape should close the popup, not exit the player: intercept in the
  // capture phase before the player's own window-level handler runs.
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        e.preventDefault();
        setState({ kind: "closed" });
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  return (
    <RefCtx.Provider value={api}>
      {children}
      <RefPopupDialog
        state={state}
        onClose={() => setState({ kind: "closed" })}
      />
    </RefCtx.Provider>
  );
}

/* ---------------- dialog ---------------- */

function RefPopupDialog({
  state,
  onClose,
}: {
  state: OpenState;
  onClose: () => void;
}) {
  const open = state.kind !== "closed";

  // lock to a snapshot of the payload so a tap on another ref while open
  // re-renders fresh content rather than mid-transition
  const [kjvRef, setKjvRef] = React.useState<string | null>(null);
  const [ppRefs, setPpRefs] = React.useState<string[] | null>(null);
  React.useEffect(() => {
    if (state.kind === "kjv") setKjvRef(state.ref);
    else if (state.kind === "pp") setPpRefs(state.refs);
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="bg-[#0d0d13] border-white/10 max-w-2xl p-0 overflow-hidden gap-0"
        aria-describedby={undefined}
      >
        {state.kind === "kjv" || (state.kind === "closed" && kjvRef) ? (
          <KjvPane refStr={kjvRef ?? ""} />
        ) : state.kind === "pp" || (state.kind === "closed" && ppRefs) ? (
          <PpPane refs={ppRefs ?? []} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- KJV pane ---------------- */

function KjvPane({ refStr }: { refStr: string }) {
  const [rows, setRows] = React.useState<
    { title: string; rows: { chapter: number; verse: number; text: string }[] } | null
  >(null);
  const [missing, setMissing] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    const parsed = parseVerseRef(refStr);
    if (!parsed) {
      setMissing(true);
      return;
    }
    loadKjv()
      .then((kjv: KjvData) => {
        if (!alive) return;
        const verseRows = collectVerses(parsed, kjv);
        if (!verseRows.length) {
          setMissing(true);
          return;
        }
        setRows({ title: refTitle(parsed), rows: verseRows });
      })
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
    };
  }, [refStr]);

  const parsed = parseVerseRef(refStr);

  return (
    <div className="flex flex-col max-h-[82vh]">
      <DialogHeader className="p-5 sm:p-6 pb-0 shrink-0">
        <p className="eyebrow text-[#e50914] flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5" /> The Word
        </p>
        <DialogTitle className="font-display text-white text-3xl tracking-wide mt-1.5">
          {rows?.title ?? refStr}
        </DialogTitle>
        <DialogDescription className="text-white/50 text-xs -mt-1">
          King James Version
        </DialogDescription>
      </DialogHeader>

      <div className="overflow-y-auto slim-scroll px-5 sm:px-6 py-5 grow">
        {missing ? (
          <p className="text-sm text-white/60 py-6">
            {parsed
              ? "This reference isn't in the bundled text — check the citation."
              : "Unrecognized reference."}
          </p>
        ) : !rows ? (
          <div className="space-y-3 py-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-4 bg-white/10 rounded animate-pulse w-[70%]" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {rows.rows.map((v) => (
              <p
                key={`${v.chapter}-${v.verse}`}
                className="font-quote text-[15px] sm:text-base leading-relaxed text-white/90 flex gap-3"
              >
                <span className="font-sans not-italic shrink-0 w-7 text-center text-[11px] font-bold text-[#e50914]/90 bg-[#e50914]/10 rounded-md pt-1 h-7">
                  {v.verse}
                </span>
                <span className="font-quote">{v.text}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 hairline-t px-5 sm:px-6 py-3.5 flex items-center justify-between">
        <span className="eyebrow text-white/35">KJV · Public Domain</span>
        <span className="text-[11px] text-white/40">{rows ? `${rows.rows.length} verses` : ""}</span>
      </div>
    </div>
  );
}

/* ---------------- Patriarchs and Prophets pane ---------------- */

function PpPane({ refs }: { refs: string[] }) {
  const [paras, setParas] = React.useState<
    { refs: string[]; book: string; author: string; paras: { ref: string; ch: number; title: string; text: string }[] } | null
  >(null);
  const [missing, setMissing] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    loadPp()
      .then((pp: PpData) => {
        if (!alive) return;
        const found = refs
          .filter((r) => pp.paragraphs[r])
          .map((r) => ({ ref: r, ...pp.paragraphs[r] }));
        if (!found.length) {
          setMissing(true);
          return;
        }
        setParas({ refs, book: pp.book, author: pp.author, paras: found });
      })
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
    };
  }, [refs]);

  return (
    <div className="flex flex-col max-h-[82vh]">
      <DialogHeader className="p-5 sm:p-6 pb-0 shrink-0">
        <p className="eyebrow text-amber-300 flex items-center gap-2">
          <Feather className="w-3.5 h-3.5" /> The Writings
        </p>
        <DialogTitle className="font-display text-white text-3xl tracking-wide mt-1.5">
          {paras?.paras[0]?.title ?? "Patriarchs and Prophets"}
        </DialogTitle>
        <DialogDescription className="text-white/50 text-xs -mt-1">
          {paras
            ? `Ellen G. White · Patriarchs and Prophets, ch. ${paras.paras[0].ch} · ${paras.refs.join(", ")}`
            : "Loading…"}
        </DialogDescription>
      </DialogHeader>

      <div className="overflow-y-auto slim-scroll px-5 sm:px-6 py-5 grow">
        {missing ? (
          <p className="text-sm text-white/60 py-6">Source paragraph unavailable.</p>
        ) : !paras ? (
          <div className="space-y-3 py-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-4 bg-white/10 rounded animate-pulse w-[65%]" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {paras.paras.map((p) => (
              <blockquote key={p.ref} className="border-l-2 border-amber-300/50 pl-4">
                <p className="font-quote text-[15px] sm:text-base leading-relaxed text-white/90">
                  {p.text}
                </p>
                <cite className="not-italic block mt-2 eyebrow text-amber-200/70">
                  PP {p.ref}
                </cite>
              </blockquote>
            ))}
            <p className="text-[11px] leading-relaxed text-white/40 pt-1">
              Full paragraph as printed in the 1917 standard edition — shown for context.
              Scene text may excerpt this passage.
            </p>
          </div>
        )}
      </div>

      <div className="shrink-0 hairline-t px-5 sm:px-6 py-3.5 flex items-center justify-between">
        <span className="eyebrow text-white/35">Ellen G. White</span>
        <span className="text-[11px] text-white/40">{paras ? `${paras.paras.length} paragraph${paras.paras.length > 1 ? "s" : ""}` : ""}</span>
      </div>
    </div>
  );
}
