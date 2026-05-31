import { create } from 'zustand';
import { MOCK_DEMO_ORIGIN } from '../mocks/quests';

interface LocationState {
  lat: number;
  lng: number;
  heading: number | null;
  speed: number | null; // m/s
  isMocked: boolean;
  setPosition: (loc: { lat: number; lng: number; heading?: number | null; speed?: number | null }) => void;
  setMocked: (m: boolean) => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  lat: MOCK_DEMO_ORIGIN.lat,
  lng: MOCK_DEMO_ORIGIN.lng,
  heading: null,
  speed: null,
  isMocked: true,
  setPosition: (loc) =>
    set({
      lat: loc.lat,
      lng: loc.lng,
      heading: loc.heading ?? null,
      speed: loc.speed ?? null,
      isMocked: false,
    }),
  setMocked: (m) => set({ isMocked: m }),
}));
