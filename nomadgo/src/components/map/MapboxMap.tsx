/**
 * Real Mapbox view. Mounted by the Map screen when
 * `EXPO_PUBLIC_MAPBOX_TOKEN` is set; otherwise we render the stylized
 * PlaceholderMap so the demo always shows something.
 *
 * On web `@rnmapbox/maps` doesn't ship a renderer, so we re-export the
 * placeholder under the same name and avoid importing the native module.
 */
import React, { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View, Pressable } from 'react-native';
import { Quest } from '../../types';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { colorForQuestType } from '../quest/QuestTypeIcon';
import { distanceMeters } from '../../lib/distance';
import { env } from '../../lib/env';
import { PlaceholderMap } from './PlaceholderMap';

interface Props {
  player: { lat: number; lng: number };
  quests: Quest[];
  onPressQuest: (quest: Quest) => void;
}

// Lazy require so the JS bundle on web doesn't try to resolve native code.
type MapboxModule = typeof import('@rnmapbox/maps');
let Mapbox: MapboxModule | null = null;
if (Platform.OS === 'ios' || Platform.OS === 'android') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Mapbox = require('@rnmapbox/maps') as MapboxModule;
  } catch {
    Mapbox = null;
  }
}

let tokenSet = false;
function ensureToken() {
  if (tokenSet || !Mapbox || !env.mapboxToken) return;
  Mapbox.setAccessToken(env.mapboxToken);
  tokenSet = true;
}

export function MapboxMap(props: Props) {
  ensureToken();

  // On web (no native module) or when the lib failed to load, render the
  // placeholder canvas so the demo still works.
  if (!Mapbox || Platform.OS === 'web') {
    return <PlaceholderMap {...props} />;
  }

  return <NativeMapboxMap {...props} />;
}

function NativeMapboxMap({ player, quests, onPressQuest }: Props) {
  if (!Mapbox) return <PlaceholderMap player={player} quests={quests} onPressQuest={onPressQuest} />;
  const { MapView, Camera, UserLocation, MarkerView } = Mapbox;

  const center = useMemo<[number, number]>(() => [player.lng, player.lat], [player.lat, player.lng]);

  useEffect(() => {
    ensureToken();
  }, []);

  return (
    <View style={styles.canvas}>
      <MapView
        style={styles.map}
        styleURL="mapbox://styles/mapbox/dark-v11"
        attributionEnabled
        logoEnabled={false}
        compassEnabled
      >
        <Camera
          centerCoordinate={center}
          zoomLevel={15}
          animationMode="flyTo"
          animationDuration={650}
        />
        <UserLocation visible androidRenderMode="normal" />
        {quests.map((q) => (
          <MarkerView key={q.id} coordinate={[q.lng, q.lat]} anchor={{ x: 0.5, y: 1 }}>
            <Pressable onPress={() => onPressQuest(q)} hitSlop={10}>
              <View
                style={[
                  styles.pin,
                  {
                    backgroundColor: colorForQuestType(q.type, q.chaos_mode),
                    borderColor: q.type === 'boss' ? colors.gold : colors.bg,
                    borderWidth: q.type === 'boss' ? 3 : 2,
                  },
                ]}
              >
                <QCText variant="caption" style={{ color: '#0B1020' }}>
                  {q.type === 'boss' ? '!' : String(Math.round(q.xp_reward / 10))}
                </QCText>
              </View>
            </Pressable>
          </MarkerView>
        ))}
      </MapView>
      <View pointerEvents="none" style={styles.legend}>
        <QCText variant="caption" color="textDim">
          NOMADGO MAP - {quests.length} pins - mapbox live
        </QCText>
      </View>
    </View>
  );
}

/** Selects whichever map renderer is available for the current build. */
export function pickMapImpl() {
  return env.mapboxToken && Platform.OS !== 'web' && Mapbox ? 'mapbox' : 'placeholder';
}

// Re-export distance helper for callers that want to debug pin filtering.
export { distanceMeters };

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: colors.bgElevated,
  },
  map: {
    flex: 1,
  },
  pin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: colors.bgCard + 'cc',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
});
