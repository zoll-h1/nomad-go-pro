import { isMockMode } from './data';
import { distanceMeters } from './distance';
import { BISHKEK_CENTER } from '../data/bishkek';

/** If real GPS is far from demo quests, snap back so pins render on the map. */
export function ensureNearQuestCluster(lat: number, lng: number): { lat: number; lng: number; snapped: boolean } {
  if (!isMockMode) {
    return { lat, lng, snapped: false };
  }
  const d = distanceMeters(lat, lng, BISHKEK_CENTER.lat, BISHKEK_CENTER.lng);
  if (d > 3000) {
    return { lat: BISHKEK_CENTER.lat, lng: BISHKEK_CENTER.lng, snapped: true };
  }
  return { lat, lng, snapped: false };
}
