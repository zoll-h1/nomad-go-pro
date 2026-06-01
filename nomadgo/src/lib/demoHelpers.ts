import { isMockMode } from './data';

/** Relaxed radius for Expo Go / mock GPS so the hackathon demo always works. */
export const DEMO_ACCEPT_RADIUS_M = 800;

export function isRelaxedDemo(isMocked: boolean, useDemoLocation: boolean): boolean {
  return isMockMode || isMocked || useDemoLocation;
}

export function canAcceptQuest(
  distanceM: number,
  isMocked: boolean,
  useDemoLocation: boolean,
): boolean {
  if (isMockMode) {
    return distanceM <= DEMO_ACCEPT_RADIUS_M;
  }
  if (isRelaxedDemo(isMocked, useDemoLocation)) {
    return distanceM <= DEMO_ACCEPT_RADIUS_M;
  }
  return distanceM <= 100;
}

export function canCompleteQuest(
  distanceM: number,
  gateMeters: number,
  isMocked: boolean,
  useDemoLocation: boolean,
): boolean {
  if (isRelaxedDemo(isMocked, useDemoLocation)) {
    return distanceM <= DEMO_ACCEPT_RADIUS_M;
  }
  return distanceM <= gateMeters;
}

export function skipProofValidation(isMocked: boolean, useDemoLocation: boolean): boolean {
  return isRelaxedDemo(isMocked, useDemoLocation);
}
