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
  onPress: () => void;
}

export function PulsingPin({ size, color, inRange, isBoss, label, onPress }: Props) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (inRange) {
      pulse.value = withRepeat(
        withTiming(1.7, { duration: 1200, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      );
    } else {
      pulse.value = withTiming(1, { duration: 200 });
    }
  }, [inRange, pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: inRange ? Math.max(0, 1.7 - pulse.value) : 0,
  }));

  const bossStyle = useAnimatedStyle(() => ({
    transform: [{ scale: isBoss ? 1 + (pulse.value - 1) * 0.15 : 1 }],
  }));

  return (
    <Pressable onPress={onPress} hitSlop={10}>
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
              borderColor: isBoss ? colors.gold : colors.bg,
              borderWidth: isBoss ? 3 : 2,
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
