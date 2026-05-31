import { TextStyle } from 'react-native';

export const typography = {
  display: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  } as TextStyle,
  h1: {
    fontSize: 26,
    fontWeight: '700',
  } as TextStyle,
  h2: {
    fontSize: 20,
    fontWeight: '700',
  } as TextStyle,
  body: {
    fontSize: 16,
    fontWeight: '500',
  } as TextStyle,
  bodySm: {
    fontSize: 14,
    fontWeight: '500',
  } as TextStyle,
  caption: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  } as TextStyle,
  mono: {
    fontFamily: 'Menlo',
    fontSize: 13,
  } as TextStyle,
} as const;
