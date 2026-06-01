/**
 * iOS / Android: Mapbox when token + native module available, else placeholder.
 */
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { Quest } from '../../types';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { colorForQuestType } from '../quest/QuestTypeIcon';
import { distanceMeters } from '../../lib/distance';
import { env, canUseNativeMapbox } from '../../lib/env';
import { PlaceholderMap } from './PlaceholderMap';

interface Props {
  player: { lat: number; lng: number };
  quests: Quest[];
  onPressQuest: (quest: Quest) => void;
  urgentIds?: Set<string>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let Mapbox: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Mapbox = require('@rnmapbox/maps');
} catch {
  Mapbox = null;
}

let tokenSet = false;
function ensureToken() {
  if (tokenSet || !Mapbox || !env.mapboxToken) return;
  Mapbox.setAccessToken(env.mapboxToken);
  tokenSet = true;
}

export function MapboxMap(props: Props) {
  ensureToken();
  if (!canUseNativeMapbox || !Mapbox) {
    return <PlaceholderMap {...props} />;
  }
  return <NativeMapboxMap {...props} />;
}

function NativeMapboxMap({ player, quests, onPressQuest, urgentIds }: Props) {
  if (!Mapbox) {
    return (
      <PlaceholderMap
        player={player}
        quests={quests}
        onPressQuest={onPressQuest}
        urgentIds={urgentIds}
      />
    );
  }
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
        {quests.map((q) => {
          const urgent = urgentIds?.has(q.id);
          return (
            <MarkerView key={q.id} coordinate={[q.lng, q.lat]} anchor={{ x: 0.5, y: 1 }}>
              <Pressable onPress={() => onPressQuest(q)} hitSlop={10}>
                <View
                  style={[
                    styles.pin,
                    {
                      backgroundColor: colorForQuestType(q.type, q.chaos_mode),
                      borderColor: urgent ? colors.danger : q.type === 'boss' ? colors.gold : colors.bg,
                      borderWidth: urgent || q.type === 'boss' ? 3 : 2,
                    },
                  ]}
                >
                  <QCText variant="caption" style={{ color: '#0B1020' }}>
                    {q.type === 'boss' ? '!' : String(Math.round(q.xp_reward / 10))}
                  </QCText>
                </View>
              </Pressable>
            </MarkerView>
          );
        })}
      </MapView>
      <View pointerEvents="none" style={styles.legend}>
        <QCText variant="caption" color="textDim">
          NOMADGO MAP - {quests.length} pins - mapbox live
        </QCText>
      </View>
    </View>
  );
}

export function pickMapImpl() {
  return canUseNativeMapbox && Mapbox ? ('mapbox' as const) : ('placeholder' as const);
}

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
