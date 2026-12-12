"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { ProgressMap, ViewState } from "./types";

interface AppStore {
  view: ViewState;
  /** history stack so Back works naturally inside the SPA */
  history: ViewState[];
  progress: ProgressMap;
  /** episode picker open state in the player */
  pickerOpen: boolean;

  goHome: () => void;
  openDetail: (id: string) => void;
  openPlayer: (id: string, slide?: number) => void;
  back: () => void;
  setPickerOpen: (open: boolean) => void;

  /** record that the user is now on slide `slide` (0-based) of episode id */
  setSlide: (id: string, slide: number, total: number) => void;
  resetEpisode: (id: string) => void;
}

export const useApp = create<AppStore>()(
  persist(
    (set, get) => ({
      view: { name: "home" },
      history: [],
      progress: {},
      pickerOpen: false,

      goHome: () => set({ view: { name: "home" }, history: [], pickerOpen: false }),

      openDetail: (id) =>
        set((s) => ({
          view: { name: "detail", episodeId: id },
          history: [...s.history, s.view],
          pickerOpen: false,
        })),

      openPlayer: (id, slide) =>
        set((s) => {
          const p = get().progress[id];
          const start = slide !== undefined ? slide : p && !p.completed ? p.slide : 0;
          return {
            view: { name: "player", episodeId: id },
            history: [...s.history, s.view],
            pickerOpen: false,
            progress: {
              ...s.progress,
              [id]: {
                slide: start,
                reached: Math.max(start, p?.reached ?? 0),
                completed: false,
                updatedAt: Date.now(),
              },
            },
          };
        }),

      back: () =>
        set((s) => {
          const h = [...s.history];
          const prev = h.pop();
          return { view: prev ?? { name: "home" }, history: h, pickerOpen: false };
        }),

      setPickerOpen: (open) => set({ pickerOpen: open }),

      setSlide: (id, slide, total) =>
        set((s) => {
          const p = s.progress[id];
          const completed = slide >= total - 1;
          return {
            progress: {
              ...s.progress,
              [id]: {
                slide,
                reached: Math.max(slide, p?.reached ?? 0),
                completed: completed || (p?.completed ?? false),
                updatedAt: Date.now(),
              },
            },
          };
        }),

      resetEpisode: (id) =>
        set((s) => ({
          progress: {
            ...s.progress,
            [id]: { slide: 0, reached: 0, completed: false, updatedAt: Date.now() },
          },
        })),
    }),
    {
      name: "byfaith-store-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ progress: s.progress }) as unknown as AppStore,
    }
  )
);
