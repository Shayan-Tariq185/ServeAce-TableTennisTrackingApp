/**
 * TableTennisApp design tokens — dark mode only.
 * These mirror tailwind.config.js so JS-side usage (icon fills, chart
 * colors, shadow colors, StyleSheet values) stays in sync with className
 * styling throughout the app.
 *
 * Updated in the UI polish pass per the Impeccable recommendations:
 *   - Near-black surfaces with real depth between layers (not flat black)
 *   - Emerald accent replaced flat green for better vibrancy
 *   - Semantic separation: success/danger/warning no longer all compete
 *     for the same green
 */

import { Platform } from 'react-native';

export const Colors = {
  // Background layers — each step is a visible lift from the one below
  background: '#0A0A0B',
  surface: '#141416', // cards, list rows (replaces old 'card')
  card: '#141416', // legacy alias so old usages don't break
  raised: '#1A1A1D', // modals, active/selected states
  sunken: '#0F0F11', // input fields, score panels

  // Borders
  borderSubtle: '#1F1F23',
  borderStrong: '#2A2A2F',

  // Brand accent — emerald, richer than the old flat green
  primary: '#4F8EF7',
  primaryStrong: '#2563EB',
  primaryDim: '#1E2E4A', // very dark blue tint for card backgrounds
  primaryGlow: 'rgba(79,142,247,0.18)',

  // Semantic — separated from brand so wins/losses/ratings don't all
  // compete for the same color
  success: '#3FE0A5',
  successBg: '#132A21',
  danger: '#E86B6B',
  dangerBg: '#2A1414',
  warning: '#E8B03F', // used for mid-range stats, not pure green
  secondary: '#5B9FE8', // info / blue
  violet: '#8B7FE8', // opponent avatars, secondary highlights

  // Text scale — off-white, not pure white (pure white vibrates on near-black)
  text: '#F2F1ED',
  textSecondary: '#9A9A9F',
  textTertiary: '#6B6B70',
  textDisabled: '#4A4A50',

  // Legacy aliases
  muted: '#9A9A9F',
  accent: '#E8B03F',
} as const;

export type ThemeColor = keyof typeof Colors;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 10,
  card: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;
