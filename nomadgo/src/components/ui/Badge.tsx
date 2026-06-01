import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { QCText } from './Text';

interface BadgeProps {
  label: string;
  color?: string;
  textColor?: string;
}

export function Pill({ label, color = colors.bgElevated, textColor = colors.text }: BadgeProps) {
  return (
    <View style={[styles.pill, { backgroundColor: color }]}>
      <QCText variant="caption" style={{ color: textColor }}>
        {label}
      </QCText>
    </View>
  );
}

/** @deprecated Use Pill */
export const Badge = Pill;

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
});
