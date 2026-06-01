import React from 'react';
import { View, StyleSheet, Pressable, ViewStyle } from 'react-native';
import { colors, spacing } from '../../theme';
import { QCText } from './Text';

interface Props {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  style?: ViewStyle;
}

export function ScreenHeader({ title, subtitle, right, onBack, style }: Props) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.left}>
        {onBack && (
          <Pressable onPress={onBack} style={styles.back} hitSlop={12}>
            <QCText variant="h2">←</QCText>
          </Pressable>
        )}
        <View style={{ flex: 1 }}>
          <QCText variant="h1">{title}</QCText>
          {subtitle ? (
            <QCText variant="bodySm" color="textMuted" style={{ marginTop: 2 }}>
              {subtitle}
            </QCText>
          ) : null}
        </View>
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  back: {
    paddingTop: 4,
    paddingRight: spacing.xs,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginLeft: spacing.sm,
  },
});
