import { useEffect, useRef } from 'react';
import { useLocationStore } from '../stores/locationStore';
import { BISHKEK_CENTER } from '../data/bishkek';
import { distanceMeters } from '../lib/distance';

const MAX_DRIFT_M = 1200;

/** Drifts player for location simulation — no LayoutAnimation (keeps map smooth). */
export function useRandomWalk(enabled = true, stepMeters = 10, intervalMs = 1200) {
  const setPosition = useLocationStore((s) => s.setPosition);
  const setMocked = useLocationStore((s) => s.setMocked);
  const tick = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    setMocked(true);

    const handle = setInterval(() => {
      tick.current += 1;
      let { lat, lng } = useLocationStore.getState();

      if (distanceMeters(lat, lng, BISHKEK_CENTER.lat, BISHKEK_CENTER.lng) > MAX_DRIFT_M) {
        lat = BISHKEK_CENTER.lat;
        lng = BISHKEK_CENTER.lng;
      }

      const dLat = (Math.random() - 0.5) * 2 * (stepMeters / 111_320);
      const dLng =
        (Math.random() - 0.5) * 2 * (stepMeters / (111_320 * Math.cos((lat * Math.PI) / 180)));

      let nextLat = lat + dLat;
      let nextLng = lng + dLng;

      if (
        distanceMeters(nextLat, nextLng, BISHKEK_CENTER.lat, BISHKEK_CENTER.lng) > MAX_DRIFT_M
      ) {
        nextLat = BISHKEK_CENTER.lat + (Math.random() - 0.5) * 0.003;
        nextLng = BISHKEK_CENTER.lng + (Math.random() - 0.5) * 0.003;
      }

      setPosition({
        lat: nextLat,
        lng: nextLng,
        heading: (tick.current * 23) % 360,
        speed: stepMeters / (intervalMs / 1000),
      });
      setMocked(true);
    }, intervalMs);

    return () => clearInterval(handle);
  }, [enabled, stepMeters, intervalMs, setPosition, setMocked]);
}
