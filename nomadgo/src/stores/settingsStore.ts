import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
  chaosMode: boolean;
  notificationsEnabled: boolean;
  /** When true, ignore real GPS and drift around the seeded origin so the
   *  app works without granting location permission. */
  useDemoLocation: boolean;
  hasCompletedOnboarding: boolean;
  city: string;
  /** Local toggle: admin tools (AI quest generation, team admin actions).
   *  Defaults to true so the demo can show them; in production this is set
   *  by checking the player's role server-side. */
  adminMode: boolean;
  toggleChaosMode: () => void;
  toggleDemoLocation: () => void;
  setNotificationsEnabled: (v: boolean) => void;
  setAdminMode: (v: boolean) => void;
  completeOnboarding: (city: string) => void;
  setCity: (city: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      chaosMode: true,
      notificationsEnabled: true,
      useDemoLocation: true,
      hasCompletedOnboarding: false,
      city: 'Almaty',
      adminMode: true,
      toggleChaosMode: () => set((s) => ({ chaosMode: !s.chaosMode })),
      toggleDemoLocation: () => set((s) => ({ useDemoLocation: !s.useDemoLocation })),
      setNotificationsEnabled: (v) => set({ notificationsEnabled: v }),
      setAdminMode: (v) => set({ adminMode: v }),
      completeOnboarding: (city) =>
        set({ hasCompletedOnboarding: true, city }),
      setCity: (city) => set({ city }),
    }),
    {
      name: 'nomadgo:settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
