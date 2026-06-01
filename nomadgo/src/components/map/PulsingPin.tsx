import React, { useEffect } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../../theme';
import { QCText } from '../ui/Text';

interface Props {
  size: number;
  color: string;
  inRange: boolean;
  isBoss: boolean;
  label: string;
  /** Render a red urgency border + faster pulse when true. */
  isUrgent?: boolean;
  onPress: () => void;
}

export function PulsingPin({ size, color, inRange, isBoss, label, isUrgent, onPress }: Props) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (inRange || isUrgent) {
      pulse.value = withRepeat(
        withTiming(1.7, { duration: isUrgent ? 800 : 1200, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      );
    } else {
      pulse.value = withTiming(1, { duration: 200 });
    }
  }, [inRange, isUrgent, pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: inRange || isUrgent ? Math.max(0, 1.7 - pulse.value) : 0,
    borderColor: isUrgent ? colors.danger : undefined,
  }));

  const bossStyle = useAnimatedStyle(() => ({
    transform: [{ scale: isBoss ? 1 + (pulse.value - 1) * 0.15 : 1 }],
  }));

  return (
    <Pressable onPress={onPress} hitSlop={16} style={styles.pressable}>
      <Animated.View style={[styles.wrap, { width: size, height: size }, bossStyle]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: color,
            },
            ringStyle,
          ]}
        />
        <View
          style={[
            styles.body,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color,
              opacity: inRange ? 1 : 0.55,
              borderColor: isUrgent ? colors.danger : isBoss ? colors.gold : colors.bg,
              borderWidth: isUrgent ? 3 : isBoss ? 3 : 2,
            },
          ]}
        >
          <QCText
            variant="caption"
            style={{ color: isBoss ? colors.gold : '#0B1020' }}
          >
            {label}
          </QCText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
  body: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
