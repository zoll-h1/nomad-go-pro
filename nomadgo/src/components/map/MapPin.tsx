import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { QCText } from '../ui/Text';

interface Props {
  size: number;
  color: string;
  label: string;
  inRange: boolean;
  isBoss: boolean;
  isUrgent?: boolean;
  onPress: () => void;
}

/** Lightweight pin — no Reanimated loops (keeps the map smooth). */
export const MapPin = React.memo(function MapPin({
  size,
  color,
  label,
  inRange,
  isBoss,
  isUrgent,
  onPress,
}: Props) {
  return (
    <Pressable onPress={onPress} hitSlop={12} style={styles.hit}>
      <View
        style={[
          styles.body,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: inRange ? 1 : 0.72,
            borderColor: isUrgent ? '#FF4D6A' : isBoss ? '#F5C842' : '#0B1020',
            borderWidth: isUrgent || isBoss ? 3 : 2,
          },
          inRange && styles.inRangeGlow,
        ]}
      >
        <QCText variant="caption" style={{ color: isBoss ? '#F5C842' : '#0B1020', fontWeight: '700' }}>
          {label}
        </QCText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  hit: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inRangeGlow: {
    shadowColor: '#5CE1E6',
    shadowOpacity: 0.45,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
});
