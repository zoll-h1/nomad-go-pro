/**
 * Web build: always use the stylized placeholder map (no @rnmapbox/maps).
 */
import React from 'react';
import { Quest } from '../../types';
import { distanceMeters } from '../../lib/distance';
import { BishkekNomadMap } from './BishkekNomadMap';

interface Props {
  player: { lat: number; lng: number };
  quests: Quest[];
  onPressQuest: (quest: Quest) => void;
  urgentIds?: Set<string>;
}

export function MapboxMap(props: Props) {
  return <BishkekNomadMap {...props} />;
}

export function pickMapImpl() {
  return 'placeholder' as const;
}

export { distanceMeters };
