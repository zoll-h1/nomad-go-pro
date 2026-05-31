import React from 'react';
import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { colors, typography } from '../../theme';

type Variant = keyof typeof typography;

interface QCTextProps extends TextProps {
  variant?: Variant;
  color?: keyof typeof colors;
  weight?: TextStyle['fontWeight'];
}

export function QCText({
  variant = 'body',
  color = 'text',
  weight,
  style,
  ...rest
}: QCTextProps) {
  return (
    <RNText
      {...rest}
      style={[
        typography[variant],
        { color: colors[color] },
        weight ? { fontWeight: weight } : null,
        style,
      ]}
    />
  );
}
