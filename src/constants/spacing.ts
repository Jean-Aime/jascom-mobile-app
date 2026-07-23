/**
 * JACOM CONNECT Design System — Spacing & Radii
 * 8px spacing system.
 */

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
} as const;

export const radius = {
  none: 0,
  sm: 8,
  DEFAULT: 12,
  md: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  full: 9999,
} as const;

export type Spacing = keyof typeof spacing;
export type Radius = keyof typeof radius;
