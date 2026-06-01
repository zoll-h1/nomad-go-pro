import { useEffect, useState } from 'react';
import { useLocationStore } from '../stores/locationStore';
import { distanceMeters } from '../lib/distance';

/** Limits map re-renders while keeping quest screens on live GPS. */
export function useThrottledLocation(minIntervalMs = 400, minMoveM = 6) {
  const lat = useLocationStore((s) => s.lat);
  const lng = useLocationStore((s) => s.lng);
  const [view, setView] = useState({ lat, lng });

  useEffect(() => {
    const moved = distanceMeters(view.lat, view.lng, lat, lng);
    if (moved < minMoveM) return;

    const handle = setTimeout(() => {
      setView({ lat, lng });
    }, minIntervalMs);

    return () => clearTimeout(handle);
  }, [lat, lng, minIntervalMs, minMoveM, view.lat, view.lng]);

  return view;
}
