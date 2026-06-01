import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { useLocationStore } from '../stores/locationStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useRandomWalk } from './useRandomWalk';
import { isMockMode } from '../lib/data';
import { ensureNearQuestCluster } from '../lib/questAnchor';

interface UseLocationOptions {
  enabled?: boolean;
  distanceInterval?: number;
}

/**
 * Real GPS when available. Optional simulation only when the user turns it on.
 * Mock/offline mode starts at the quest cluster — no automatic drifting.
 */
export function useLocation({ enabled = true, distanceInterval = 8 }: UseLocationOptions = {}) {
  const setPosition = useLocationStore((s) => s.setPosition);
  const setMocked = useLocationStore((s) => s.setMocked);
  const snapToDemoOrigin = useLocationStore((s) => s.snapToDemoOrigin);
  const useDemoLocation = useSettingsStore((s) => s.useDemoLocation);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const bootedRef = useRef(false);

  useRandomWalk(useDemoLocation && enabled, 12, 2000);

  useEffect(() => {
    if (!enabled || bootedRef.current) return;
    bootedRef.current = true;
    if (isMockMode && !useDemoLocation) {
      snapToDemoOrigin();
    }
  }, [enabled, useDemoLocation, snapToDemoOrigin]);

  useEffect(() => {
    if (!enabled || useDemoLocation) {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      if (useDemoLocation) {
        setMocked(true);
      }
      return;
    }

    let cancelled = false;

    async function start() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) {
          if (isMockMode) {
            snapToDemoOrigin();
          }
          return;
        }

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;

        let lat = current.coords.latitude;
        let lng = current.coords.longitude;
        let mocked = false;
        if (isMockMode) {
          const anchored = ensureNearQuestCluster(lat, lng);
          lat = anchored.lat;
          lng = anchored.lng;
          mocked = anchored.snapped;
        }
        setMocked(mocked);
        setPosition({
          lat,
          lng,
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
            let nextLat = loc.coords.latitude;
            let nextLng = loc.coords.longitude;
            if (isMockMode) {
              const anchored = ensureNearQuestCluster(nextLat, nextLng);
              nextLat = anchored.lat;
              nextLng = anchored.lng;
              if (anchored.snapped) {
                setMocked(true);
              }
            } else {
              setMocked(false);
            }
            setPosition({
              lat: nextLat,
              lng: nextLng,
              heading: loc.coords.heading ?? null,
              speed: loc.coords.speed ?? null,
            });
          },
        );
        subscriptionRef.current = sub;
      } catch {
        if (isMockMode) {
          snapToDemoOrigin();
        }
        if (Platform.OS !== 'web') {
          // eslint-disable-next-line no-console
          console.warn('[NomadGo] Location unavailable — using demo quest area.');
        }
      }
    }

    start();
    return () => {
      cancelled = true;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [
    enabled,
    useDemoLocation,
    distanceInterval,
    setPosition,
    setMocked,
    snapToDemoOrigin,
  ]);
}
