export type SceneKind =
  | "title"
  | "story"
  | "verse"
  | "discussion"
  | "reflection"
  | "upnext";

export interface SceneBlock {
  /** text content */
  t: string;
  /** emphasized in source deck (large type) */
  big?: boolean;
  /** bold in source deck */
  b?: boolean;
  /** discussion/reflection question */
  q?: boolean;
  /** scripture reference line (Gen 4:1-3, Hebrews 11:4 ...) */
  ref?: boolean;
  /** hero pull-quote — the episode's signature line from the Writings,
      rendered large (once per episode, closing beat) */
  hero?: boolean;
  /** source-deck font size hint (unused for layout, kept for fidelity) */
  sz?: number;
  /** verbatim quotation from Patriarchs and Prophets — renders as a
      styled quotation with an EGW attribution */
  pp?: { refs: string[]; ch: number; chTitle: string };
}

export type ArtKind = "strip" | "bg" | "wide" | "accent";

export interface Scene {
  kind: SceneKind;
  /** chapter label from the deck, e.g. "BACKSTORY I", "The Prayer" */
  label?: string;
  blocks: SceneBlock[];
  art?: string;
  artKind?: ArtKind;
}

export interface Episode {
  id: string;
  season: number;
  episode: number;
  title: string;
  arc: string;
  special: boolean;
  verse: string;
  ref: string;
  synopsis: string;
  cover: string;
  scenes: Scene[];
}

export interface Season {
  n: number;
  name: string;
  tagline: string;
  desc: string;
}

export interface ComingSoon {
  title: string;
  cover: string;
  note: string;
}

export interface SeriesData {
  brand: string;
  series: string;
  seasons: Season[];
  episodes: Episode[];
  comingSoon: ComingSoon;
}

export interface Progress {
  /** current scene index (0-based) the user is on */
  slide: number;
  /** furthest scene index reached (0-based) */
  reached: number;
  completed: boolean;
  updatedAt: number;
}

export type ProgressMap = Record<string, Progress>;

export type ViewName = "home" | "detail" | "player";

export interface ViewState {
  name: ViewName;
  episodeId?: string;
}
