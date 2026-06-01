import React from 'react';
import {
  Pressable,
  PressableProps,
  ActivityIndicator,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { QCText } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  left?: React.ReactNode;
  right?: React.ReactNode;
  style?: ViewStyle;
}

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading,
  left,
  right,
  style,
  disabled,
  ...rest
}: ButtonProps) {
  const palette = palettes[variant];
  const sz = sizes[size];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          paddingVertical: sz.py,
          paddingHorizontal: sz.px,
          opacity: isDisabled ? 0.6 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={palette.fg} />
        ) : (
          <>
            {left}
            <QCText
              variant={sz.variant}
              style={{ color: palette.fg, marginHorizontal: spacing.xs }}
            >
              {title}
            </QCText>
            {right}
          </>
        )}
      </View>
    </Pressable>
  );
}

const palettes = {
  primary: {
    bg: colors.primary,
    border: colors.primaryDark,
    fg: colors.text,
  },
  secondary: {
    bg: colors.bgElevated,
    border: colors.border,
    fg: colors.text,
  },
  ghost: {
    bg: 'transparent',
    border: 'transparent',
    fg: colors.text,
  },
  danger: {
    bg: colors.danger,
    border: colors.danger,
    fg: '#1a0000',
  },
} as const;

const sizes = {
  sm: { py: 8, px: 14, variant: 'bodySm' as const },
  md: { py: 12, px: 18, variant: 'body' as const },
  lg: { py: 16, px: 22, variant: 'h2' as const },
} as const;

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
