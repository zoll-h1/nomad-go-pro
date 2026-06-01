/**
 * Fast demo map: fixed grid background, throttled pin positions, drag to pan.
 */
import React, { useMemo, useState, useCallback } from 'react';
import { View, StyleSheet, LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { Quest } from '../../types';
import { colors, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { colorForQuestType } from '../quest/QuestTypeIcon';
import { distanceMeters } from '../../lib/distance';
import { MapPin } from './MapPin';

interface Props {
  player: { lat: number; lng: number };
  quests: Quest[];
  onPressQuest: (quest: Quest) => void;
  spanMeters?: number;
  urgentIds?: Set<string>;
}

type PinLayout = {
  id: string;
  x: number;
  y: number;
  dist: number;
  quest: Quest;
};

const QuestPinLayer = React.memo(function QuestPinLayer({
  pins,
  urgentIds,
  onPressQuest,
}: {
  pins: PinLayout[];
  urgentIds?: Set<string>;
  onPressQuest: (quest: Quest) => void;
}) {
  return (
    <>
      {pins.map((p) => {
        const isBoss = p.quest.type === 'boss';
        const pinSize = isBoss ? 52 : 40;
        return (
          <View
            key={p.id}
            style={{
              position: 'absolute',
              left: p.x - pinSize / 2,
              top: p.y - pinSize / 2,
              zIndex: isBoss ? 12 : 10,
            }}
          >
            <MapPin
              size={pinSize}
              color={colorForQuestType(p.quest.type, p.quest.chaos_mode)}
              inRange={p.dist <= 100}
              isBoss={isBoss}
              isUrgent={urgentIds?.has(p.id)}
              label={isBoss ? '!' : String(Math.round(p.quest.xp_reward / 10))}
              onPress={() => onPressQuest(p.quest)}
            />
          </View>
        );
      })}
    </>
  );
});

function PlaceholderMapInner({
  player,
  quests,
  onPressQuest,
  spanMeters = 900,
  urgentIds,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    }
  }, []);

  const metersPerDegLat = 111_320;
  const metersPerDegLng = useMemo(
    () => 111_320 * Math.cos((player.lat * Math.PI) / 180),
    [player.lat],
  );

  const { width, height } = size;
  const shorter = Math.min(width || 1, height || 1);
  const pxPerMeter = shorter / spanMeters;

  const pins = useMemo((): PinLayout[] => {
    if (width === 0 || height === 0) return [];
    const cx = width / 2;
    const cy = height / 2;
    return quests.map((q) => {
      const dxM = (q.lng - player.lng) * metersPerDegLng;
      const dyM = (q.lat - player.lat) * metersPerDegLat;
      return {
        id: q.id,
        x: cx + dxM * pxPerMeter,
        y: cy - dyM * pxPerMeter,
        dist: distanceMeters(player.lat, player.lng, q.lat, q.lng),
        quest: q,
      };
    });
  }, [quests, player.lat, player.lng, width, height, metersPerDegLng, pxPerMeter]);

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      startX.value = panX.value;
      startY.value = panY.value;
    })
    .onUpdate((e) => {
      panX.value = startX.value + e.translationX;
      panY.value = startY.value + e.translationY;
    });

  const worldStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: panX.value }, { translateY: panY.value }],
  }));

  if (width === 0) {
    return <View style={styles.canvas} onLayout={onLayout} />;
  }

  const center = { x: width / 2, y: height / 2 };
  const ring100 = 100 * pxPerMeter;

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.canvas} onLayout={onLayout}>
        <Animated.View style={[styles.world, { width, height }, worldStyle]}>
          <View style={styles.gridBg} pointerEvents="none" />
          <View
            pointerEvents="none"
            style={[
              styles.rangeRing,
              {
                left: center.x - ring100,
                top: center.y - ring100,
                width: ring100 * 2,
                height: ring100 * 2,
                borderRadius: ring100,
              },
            ]}
          />

          <QuestPinLayer pins={pins} urgentIds={urgentIds} onPressQuest={onPressQuest} />

          <View pointerEvents="none" style={[styles.player, { left: center.x - 10, top: center.y - 10 }]}>
            <View style={styles.playerDot} />
          </View>
        </Animated.View>

        <View pointerEvents="none" style={styles.hint}>
          <QCText variant="caption" color="textDim">
            Drag to explore · tap a pin · {quests.length} quests
          </QCText>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: '#12182A',
    overflow: 'hidden',
  },
  world: {
    position: 'relative',
  },
  gridBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#12182A',
    opacity: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rangeRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: colors.primary,
    opacity: 0.35,
  },
  player: {
    position: 'absolute',
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  playerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: '#fff',
  },
  hint: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.bgCard + 'dd',
    paddingVertical: spacing.xs,
    borderRadius: 8,
    zIndex: 30,
  },
});

export const PlaceholderMap = React.memo(PlaceholderMapInner);
