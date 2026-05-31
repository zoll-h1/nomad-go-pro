/**
 * Real GPS hook. Subscribes to expo-location updates at 5 m intervals and
 * pushes them into the shared `locationStore`. Falls back gracefully when
 * the user denies permission or runs on web without a Geolocation API.
 *
 * The "demo mode" random walk hook (useRandomWalk) is still used when the
 * settings store flips `useDemoLocation` on, so reviewers can showcase the
 * app without granting GPS permission.
 */
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { useLocationStore } from '../stores/locationStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useRandomWalk } from './useRandomWalk';

interface UseLocationOptions {
  enabled?: boolean;
  distanceInterval?: number;
}

export function useLocation({ enabled = true, distanceInterval = 5 }: UseLocationOptions = {}) {
  const setPosition = useLocationStore((s) => s.setPosition);
  const setMocked = useLocationStore((s) => s.setMocked);
  const demoMode = useSettingsStore((s) => s.useDemoLocation);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);

  // When demo mode is on, we drift the player around the seeded origin so the
  // map feels alive without needing real GPS.
  useRandomWalk(enabled && demoMode, 6, 2200);

  useEffect(() => {
    if (!enabled || demoMode) {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      return;
    }
    let cancelled = false;

    async function start() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) {
          setMocked(true);
          return;
        }
        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;
        setPosition({
          lat: current.coords.latitude,
          lng: current.coords.longitude,
          heading: current.coords.heading ?? null,
          speed: current.coords.speed ?? null,
        });
        const sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval,
            timeInterval: 4000,
          },
          (loc) => {
            setPosition({
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              heading: loc.coords.heading ?? null,
              speed: loc.coords.speed ?? null,
            });
          },
        );
        subscriptionRef.current = sub;
      } catch (e) {
        // Either the platform doesn't support it (e.g. web without HTTPS)
        // or the user denied permission — fall back to mocked location.
        setMocked(true);
        if (Platform.OS !== 'web') {
          // eslint-disable-next-line no-console
          console.warn('[useLocation] start failed', e);
        }
      }
    }

    start();
    return () => {
      cancelled = true;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [enabled, demoMode, distanceInterval, setPosition, setMocked]);
}
