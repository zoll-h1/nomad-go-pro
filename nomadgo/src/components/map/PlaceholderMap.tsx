/**
 * Stylized "map" canvas used for the 1-day demo. Real Mapbox lands in Tier 2.
 *
 * Projects player + quest coords onto a grid so we get a real
 * tap-pin -> open-detail interaction without any native map dependency.
 */
import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Quest } from '../../types';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { colorForQuestType } from '../quest/QuestTypeIcon';
import { distanceMeters } from '../../lib/distance';
import { PulsingPin } from './PulsingPin';

interface Props {
  player: { lat: number; lng: number };
  quests: Quest[];
  onPressQuest: (quest: Quest) => void;
  spanMeters?: number;
}

export function PlaceholderMap({ player, quests, onPressQuest, spanMeters = 800 }: Props) {
  const { width, height } = Dimensions.get('window');
  const mapHeight = height - 220;

  const metersPerDegLat = 111_320;
  const metersPerDegLng = useMemo(
    () => 111_320 * Math.cos((player.lat * Math.PI) / 180),
    [player.lat],
  );

  const shorter = Math.min(width, mapHeight);
  const pxPerMeter = shorter / spanMeters;

  function project(lat: number, lng: number) {
    const dxM = (lng - player.lng) * metersPerDegLng;
    const dyM = (lat - player.lat) * metersPerDegLat;
    return {
      x: width / 2 + dxM * pxPerMeter,
      y: mapHeight / 2 - dyM * pxPerMeter,
    };
  }

  return (
    <View style={[styles.canvas, { height: mapHeight }]}>
      <Grid width={width} height={mapHeight} />
      <RangeRings size={mapHeight} center={{ x: width / 2, y: mapHeight / 2 }} pxPerMeter={pxPerMeter} />

      {quests.map((q) => {
        const { x, y } = project(q.lat, q.lng);
        const dist = distanceMeters(player.lat, player.lng, q.lat, q.lng);
        const inRange = dist <= 100;
        const isBoss = q.type === 'boss';
        const size = isBoss ? 56 : 36;
        return (
          <View
            key={q.id}
            style={{
              position: 'absolute',
              left: x - size / 2,
              top: y - size / 2,
            }}
          >
            <PulsingPin
              size={size}
              color={colorForQuestType(q.type, q.chaos_mode)}
              inRange={inRange}
              isBoss={isBoss}
              label={isBoss ? '!' : String(Math.round(q.xp_reward / 10))}
              onPress={() => onPressQuest(q)}
            />
          </View>
        );
      })}

      <PlayerDot left={width / 2 - 16} top={mapHeight / 2 - 16} />

      <View style={styles.compass}>
        <QCText variant="caption" color="textMuted">N</QCText>
      </View>

      <View style={styles.attribution}>
        <QCText variant="caption" color="textDim">
          NOMADGO MAP - {quests.length} pins - hackathon demo
        </QCText>
      </View>
    </View>
  );
}

function PlayerDot({ left, top }: { left: number; top: number }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(2.2, { duration: 1600, easing: Easing.out(Easing.quad) }),
      -1,
      false,
    );
  }, [pulse]);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: Math.max(0, 1.6 - pulse.value),
  }));
  return (
    <View style={[styles.player, { left, top }]}>
      <Animated.View style={[styles.playerRing, ringStyle]} />
      <View style={styles.playerDot} />
    </View>
  );
}

function Grid({ width, height }: { width: number; height: number }) {
  const cells: React.ReactNode[] = [];
  const step = 60;
  for (let x = 0; x < width; x += step) {
    cells.push(<View key={`vx${x}`} style={[styles.gridLine, { left: x, width: 1, height }]} />);
  }
  for (let y = 0; y < height; y += step) {
    cells.push(<View key={`hy${y}`} style={[styles.gridLine, { top: y, width, height: 1 }]} />);
  }
  return <>{cells}</>;
}

function RangeRings({
  size,
  center,
  pxPerMeter,
}: {
  size: number;
  center: { x: number; y: number };
  pxPerMeter: number;
}) {
  const rings = [100, 250, 500];
  return (
    <>
      {rings.map((meters) => {
        const r = meters * pxPerMeter;
        return (
          <View
            key={meters}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: center.x - r,
              top: center.y - r,
              width: r * 2,
              height: r * 2,
              borderRadius: r,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: 0.4,
            }}
          />
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  canvas: {
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    backgroundColor: colors.border,
    opacity: 0.35,
  },
  player: {
    position: 'absolute',
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerRing: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  playerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: '#ffffffaa',
  },
  compass: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  attribution: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: colors.bgCard + 'cc',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
});
