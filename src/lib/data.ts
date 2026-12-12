import episodesJson from "@/data/episodes.json";
import type { Episode, Season, SeriesData } from "./types";

export const data = episodesJson as unknown as SeriesData;

export const seasons: Season[] = data.seasons;

export const episodes: Episode[] = data.episodes;

export function getEpisode(id: string): Episode | undefined {
  return episodes.find((e) => e.id === id);
}

export function episodesOfSeason(n: number): Episode[] {
  return episodes.filter((e) => e.season === n);
}

export function seasonInfo(n: number): Season | undefined {
  return seasons.find((s) => s.n === n);
}

/** The next episode in overall saga order (season -> episode). */
export function nextEpisode(id: string): Episode | undefined {
  const idx = episodes.findIndex((e) => e.id === id);
  if (idx >= 0 && idx < episodes.length - 1) return episodes[idx + 1];
  return undefined;
}

/** Total scenes across the whole saga. */
export const totalSlides = episodes.reduce(
  (acc, e) => acc + e.scenes.length,
  0
);

export const TOTAL_EPISODES = episodes.length;

/** Number of talk-moments (discussion + reflection scenes) in an episode. */
export function talkMoments(ep: Episode): number {
  return ep.scenes.filter(
    (s) => s.kind === "discussion" || s.kind === "reflection"
  ).length;
}

/** Ambient landscape still (rendered title card) — used as decorative backdrop. */
export function heroStill(ep: Episode): string {
  return `/images/episodes/${ep.id}/slide-01.jpg`;
}
