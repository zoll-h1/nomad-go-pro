import { useEffect, useRef } from 'react';
import { useLocationStore } from '../stores/locationStore';

/**
 * Demo helper: drifts the player position around the seeded origin so the
 * map feels alive during the demo. Replaced by real expo-location in Tier 2.
 */
export function useRandomWalk(enabled = true, stepMeters = 8, intervalMs = 1800) {
  const setPosition = useLocationStore((s) => s.setPosition);
  const setMocked = useLocationStore((s) => s.setMocked);
  const tick = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    setMocked(true);
    const handle = setInterval(() => {
      tick.current += 1;
      const { lat, lng } = useLocationStore.getState();
      // Convert meters to degrees (lat ~= 111_320 m/deg)
      const dLat = (Math.random() - 0.5) * 2 * (stepMeters / 111_320);
      const dLng = (Math.random() - 0.5) * 2 * (stepMeters / (111_320 * Math.cos((lat * Math.PI) / 180)));
      setPosition({
        lat: lat + dLat,
        lng: lng + dLng,
        heading: (tick.current * 17) % 360,
        speed: stepMeters / (intervalMs / 1000),
      });
      // Mark as mocked (setPosition flips it to false; keep it labeled correctly)
      setMocked(true);
    }, intervalMs);
    return () => clearInterval(handle);
  }, [enabled, stepMeters, intervalMs, setPosition, setMocked]);
}
