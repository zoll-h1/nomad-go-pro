/**
 * NomadGo color tokens. Quest-type colors follow doc Section 4.2:
 * blue=Trivia, orange=Photo, red=Puzzle, yellow=Chaos, purple=Boss.
 */
export const colors = {
  bg: '#0B1020',
  bgElevated: '#141A2E',
  bgCard: '#1B2440',
  border: '#2B3556',
  text: '#F5F7FF',
  textMuted: '#8B94B8',
  textDim: '#5D6688',

  primary: '#7C5CFF',
  primaryDark: '#5B3FE6',
  accent: '#22D3EE',

  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',

  xp: '#FFD166',
  streak: '#FF6B6B',
  gold: '#FFD700',

  questScan: '#22D3EE',
  questTrivia: '#3B82F6',
  questPhoto: '#F97316',
  questPuzzle: '#EF4444',
  questSocial: '#A855F7',
  questChaos: '#FBBF24',
  questBoss: '#7C3AED',

  overlay: 'rgba(0, 0, 0, 0.55)',
  shadow: 'rgba(0, 0, 0, 0.4)',
} as const;

export type ColorKey = keyof typeof colors;
