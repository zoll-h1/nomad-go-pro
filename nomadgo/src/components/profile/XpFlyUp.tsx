import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../../theme';
import { QCText } from '../ui/Text';
import { usePlayerStore } from '../../stores/playerStore';

/**
 * Global XP toast. Listens to playerStore.lastXpDelta and animates
 * a "+N XP" pop above the bottom tab bar whenever XP is awarded.
 */
export function XpFlyUp() {
  const delta = usePlayerStore((s) => s.lastXpDelta);
  const consume = usePlayerStore((s) => s.consumeXpDelta);

  const y = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    if (!delta) return;
    y.value = 0;
    opacity.value = 0;
    scale.value = 0.8;
    opacity.value = withTiming(1, { duration: 220 });
    scale.value = withSequence(
      withTiming(1.15, { duration: 240, easing: Easing.out(Easing.back(2)) }),
      withTiming(1, { duration: 160 }),
    );
    y.value = withTiming(-120, { duration: 1400, easing: Easing.out(Easing.cubic) }, () => {
      opacity.value = withTiming(0, { duration: 240 }, () => {
        runOnJS(consume)();
      });
    });
  }, [delta, y, opacity, scale, consume]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!delta) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, style]}>
      <QCText variant="display" style={styles.text}>
        +{delta} XP
      </QCText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    bottom: 90,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999,
  },
  text: {
    color: colors.xp,
    textShadowColor: '#000a',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
});
