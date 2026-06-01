import { create } from 'zustand';
import { BISHKEK_CENTER } from '../data/bishkek';

interface LocationState {
  lat: number;
  lng: number;
  heading: number | null;
  speed: number | null;
  isMocked: boolean;
  setPosition: (loc: {
    lat: number;
    lng: number;
    heading?: number | null;
    speed?: number | null;
  }) => void;
  /** Snap to demo cluster without clearing the mocked flag. */
  snapToDemoOrigin: () => void;
  setMocked: (m: boolean) => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  lat: BISHKEK_CENTER.lat,
  lng: BISHKEK_CENTER.lng,
  heading: null,
  speed: null,
  isMocked: true,
  setPosition: (loc) =>
    set({
      lat: loc.lat,
      lng: loc.lng,
      heading: loc.heading ?? null,
      speed: loc.speed ?? null,
    }),
  snapToDemoOrigin: () =>
    set({
      lat: BISHKEK_CENTER.lat,
      lng: BISHKEK_CENTER.lng,
      heading: null,
      speed: null,
      isMocked: true,
    }),
  setMocked: (m) => set({ isMocked: m }),
}));
