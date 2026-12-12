/** Verse-reference parsing + bundled-text loaders (KJV & Patriarchs and Prophets).
 *
 * Refs in the deck look like: "Gen 4: 1-3", "Genesis 15:2-3", "Genesis 16:1,2",
 * "Hebrews 11: 5, 6", "HEBREWS 11:8-10", "Genesis 28" (whole chapter),
 * "Genesis 6-7" (chapter range). Inline citations inside narrative text
 * ("Matthew 5:8.", "Genesis 45: 28") follow the same shapes.
 */

export interface VerseRef {
  /** canonical book name, matches kjv.json keys */
  book: string;
  /** first chapter to display */
  chapter: number;
  /** all chapters to display (single entry for verse-level refs) */
  chapters: number[];
  /** verse numbers within `chapter`; empty = whole chapter */
  verses: number[];
  /** true when the ref pins specific verses, not whole chapters */
  hasVerses: boolean;
}

export interface KjvData {
  translation: string;
  books: Record<string, { chapters: Record<string, string[]> }>;
}

export interface PpData {
  book: string;
  author: string;
  paragraphs: Record<string, { ch: number; title: string; text: string }>;
}

/* canonical book names (must match public/kjv.json) */
const BOOK_NAMES = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua",
  "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings",
  "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job",
  "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", "Isaiah",
  "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
  "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai",
  "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts",
  "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians",
  "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians",
  "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James",
  "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation",
];

/** lowercase alias -> canonical name */
const ALIASES: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const n of BOOK_NAMES) m[n.toLowerCase()] = n;
  const abbr: Record<string, string> = {
    gen: "Genesis", ge: "Genesis",
    ex: "Exodus", exod: "Exodus",
    lev: "Leviticus", num: "Numbers", deut: "Deuteronomy",
    josh: "Joshua", judg: "Judges",
    "1 sam": "1 Samuel", "2 sam": "2 Samuel", "1 kgs": "1 Kings", "2 kgs": "2 Kings",
    "1 chr": "1 Chronicles", "2 chr": "2 Chronicles",
    ps: "Psalms", psalm: "Psalms", prov: "Proverbs", eccl: "Ecclesiastes",
    song: "Song of Solomon", isa: "Isaiah", jer: "Jeremiah", lam: "Lamentations",
    ezek: "Ezekiel", dan: "Daniel", hos: "Hosea", obad: "Obadiah",
    mic: "Micah", hab: "Habakkuk", zeph: "Zephaniah", hag: "Haggai",
    zech: "Zechariah", mal: "Malachi",
    matt: "Matthew", mk: "Mark",
    rom: "Romans",
    gal: "Galatians", eph: "Ephesians", phil: "Philippians", col: "Colossians",
    "1 thess": "1 Thessalonians", "2 thess": "2 Thessalonians",
    "1 tim": "1 Timothy", "2 tim": "2 Timothy",
    philem: "Philemon", heb: "Hebrews",
    "1 pet": "1 Peter", "2 pet": "2 Peter",
    rev: "Revelation",
    "1 cor": "1 Corinthians", "2 cor": "2 Corinthians",
    "1 samuel": "1 Samuel", "2 samuel": "2 Samuel",
    "1 kings": "1 Kings", "2 kings": "2 Kings",
    "1 peter": "1 Peter", "2 peter": "2 Peter",
    "1 john": "1 John", "2 john": "2 John", "3 john": "3 John",
    "1 timothy": "1 Timothy", "2 timothy": "2 Timothy",
    "1 thessalonians": "1 Thessalonians", "2 thessalonians": "2 Thessalonians",
    "1 chronicles": "1 Chronicles", "2 chronicles": "2 Chronicles",
    "1 corinthians": "1 Corinthians", "2 corinthians": "2 Corinthians",
  };
  Object.assign(m, abbr);
  return m;
})();

/** sorted alias keys, longest first — for greedy matching */
const ALIAS_KEYS = Object.keys(ALIASES).sort((a, b) => b.length - a.length);

function expandRange(a: number, b: number, cap = 220): number[] | null {
  if (b < a || b - a > cap) return null;
  const out: number[] = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

/** Parse a verse reference string.
 *  Returns null when the string is not a recognizable scripture ref. */
export function parseVerseRef(input: string): VerseRef | null {
  const s = input.trim().replace(/\s+/g, " ");
  if (!s || s.length > 60) return null;
  const lower = s.toLowerCase();

  for (const alias of ALIAS_KEYS) {
    if (!lower.startsWith(alias + " ")) continue;
    const r = lower.slice(alias.length + 1).trim().replace(/\s+/g, "");
    if (!r || !/^\d/.test(r)) continue;

    // chapter range only: "6-7"
    let m = r.match(/^(\d{1,3})-(\d{1,3})$/);
    if (m) {
      const chs = expandRange(+m[1], +m[2], 40);
      if (chs)
        return { book: ALIASES[alias], chapter: +m[1], chapters: chs, verses: [], hasVerses: false };
    }
    // chapter only: "28"
    m = r.match(/^(\d{1,3})$/);
    if (m) {
      const ch = +m[1];
      return { book: ALIASES[alias], chapter: ch, chapters: [ch], verses: [], hasVerses: false };
    }
    // chapter + verses: "4:1-3", "16:1,2", "11:5-6"
    m = r.match(/^(\d{1,3}):(\d{1,3}(?:-\d{1,3})?(?:,\d{1,3}(?:-\d{1,3})?)*)$/);
    if (m && m[2]) {
      const verses: number[] = [];
      for (const part of m[2].split(",")) {
        const vm = part.match(/^(\d{1,3})(?:-(\d{1,3}))?$/);
        if (!vm) continue;
        if (vm[2]) {
          const rng = expandRange(+vm[1], +vm[2], 200);
          if (!rng) continue;
          verses.push(...rng);
        } else verses.push(+vm[1]);
      }
      if (verses.length)
        return {
          book: ALIASES[alias], chapter: +m[1], chapters: [+m[1]],
          verses: [...new Set(verses)].sort((a, b) => a - b), hasVerses: true,
        };
    }
    // "4:" (chapter + dangling colon, as seen on some slides)
    m = r.match(/^(\d{1,3}):$/);
    if (m) {
      const ch = +m[1];
      return { book: ALIASES[alias], chapter: ch, chapters: [ch], verses: [], hasVerses: false };
    }
  }
  return null;
}

/* ---------- bundled text loaders (lazy, module-cached) ---------- */

let kjvPromise: Promise<KjvData> | null = null;
export function loadKjv(): Promise<KjvData> {
  if (!kjvPromise) kjvPromise = fetch("/kjv.json").then((r) => r.json() as Promise<KjvData>);
  return kjvPromise;
}

let ppPromise: Promise<PpData> | null = null;
export function loadPp(): Promise<PpData> {
  if (!ppPromise) ppPromise = fetch("/pp.json").then((r) => r.json() as Promise<PpData>);
  return ppPromise;
}

export interface VerseRow {
  chapter: number;
  verse: number;
  text: string;
}

/** Collect the verse rows a parsed ref points at (whole chapters fill in). */
export function collectVerses(ref: VerseRef, kjv: KjvData): VerseRow[] {
  const book = kjv.books[ref.book];
  if (!book) return [];
  const rows: VerseRow[] = [];
  for (const ch of ref.chapters) {
    const verses = book.chapters[String(ch)];
    if (!verses) continue;
    const pick = ref.hasVerses && ch === ref.chapter ? ref.verses : null;
    verses.forEach((text, i) => {
      if (!pick || pick.includes(i + 1)) rows.push({ chapter: ch, verse: i + 1, text });
    });
  }
  return rows;
}

/* ---------- inline citation detection in narrative text ---------- */

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** bare book-name patterns (the 1/2/3 prefix is matched separately) */
const WORD_NAMES = [...new Set(BOOK_NAMES.map((n) => n.replace(/^[123]\s+/, "")))].map(
  (n) => n.toLowerCase().split(" ").map(escapeRe).join("\\s?")
);
const WORD_ABBRS = [
  "gen", "ge", "ex", "exod", "lev", "num", "deut", "josh", "judg", "ruth",
  "ps", "psalm", "prov", "eccl", "isa", "jer", "lam", "ezek", "dan", "hos",
  "obad", "mic", "hab", "zeph", "hag", "zech", "mal", "matt", "mk", "rom",
  "gal", "eph", "phil", "col", "heb", "rev",
].map(escapeRe);

/** inline citation pattern: book name + chapter (optionally :verse[-verse]) */
const INLINE_SRC = `\\b((?:[123]\\s?)?(?:${WORD_NAMES.join("|")}|${WORD_ABBRS.join("|")})\\s+\\d{1,3}(?::\\s?\\d{1,3}(?:\\s?[-\u2013]\\s?\\d{1,3})?(?:,\\s?\\d{1,3}(?:\\s?[-\u2013]\\s?\\d{1,3})?)*|\\s?[-\u2013]\\s?\\d{1,3})?)`;

export interface InlineMatch {
  /** exact text as written in the source (to render) */
  raw: string;
  /** normalized ref string for parsing */
  norm: string;
}

/** Find scripture citations inside a piece of narrative text. */
export function findInlineRefs(text: string): InlineMatch[] {
  const out: InlineMatch[] = [];
  const re = new RegExp(INLINE_SRC, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const raw = m[0];
    const norm = raw
      .replace(/\s+/g, " ")
      .replace(/\s*:\s*/g, ":")
      .replace(/\s*[-\u2013]\s*/g, "-")
      .replace(/\s*,\s*/g, ",");
    if (parseVerseRef(norm)) out.push({ raw, norm });
  }
  return out;
}

/** Verse display title, e.g. "Genesis 4:1-3" or "Genesis 6-7". */
export function refTitle(ref: VerseRef): string {
  if (ref.hasVerses) {
    const v = ref.verses;
    const last = v[v.length - 1];
    const first = v[0];
    const span = v.length > 1 && last - first === v.length - 1 ? `-${last}` : "";
    const list = v.length > 1 && span === "" ? `, ${v.slice(1).join(",")}` : "";
    return `${ref.book} ${ref.chapter}:${first}${span}${list}`;
  }
  if (ref.chapters.length > 1) {
    return `${ref.book} ${ref.chapters[0]}-${ref.chapters[ref.chapters.length - 1]}`;
  }
  return `${ref.book} ${ref.chapter}`;
}
