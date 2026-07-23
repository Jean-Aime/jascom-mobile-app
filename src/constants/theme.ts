import { colors } from './colors';
import { spacing, radius } from './spacing';
import { typography, fontFamilies } from './typography';

/**
 * Centralized theme object. Import from here rather than individual files.
 */
export const theme = {
  colors,
  spacing,
  radius,
  typography,
  fontFamilies,
};

export type Theme = typeof theme;
