/**
 * JACOM CONNECT — Responsive Utilities
 *
 * Device classes covered:
 *   small  : 320–374 px  (Nokia 1/2/3, budget Android, iPhone SE 1st gen)
 *   medium : 375–413 px  (iPhone SE 2/3, iPhone 14, Pixel 6, Galaxy S22)
 *   large  : 414–479 px  (iPhone 14 Plus/Pro Max, Galaxy S23 Ultra)
 *   tablet : 480+ px     (iPad mini, iPad, large Android tablets)
 */

import { Dimensions, PixelRatio, Platform } from 'react-native';

const WEB_MAX = 430;
const { width: _W, height: SCREEN_H } = Dimensions.get('window');
const SCREEN_W = Platform.OS === 'web' ? Math.min(_W, WEB_MAX) : _W;

// ── Device class flags ────────────────────────────────────────────────────────
export const isSmallPhone  = SCREEN_W < 375;
export const isMediumPhone = SCREEN_W >= 375 && SCREEN_W < 414;
export const isLargePhone  = SCREEN_W >= 414 && SCREEN_W < 480;
export const isTablet      = SCREEN_W >= 480;
export const isIOS         = Platform.OS === 'ios';

// Base design width — iPhone 14 (390 px logical)
const BASE_W = 390;
const BASE_H = 844;

/** Scale a dp value proportionally to screen width. */
export function rw(size: number): number {
  return Math.round(PixelRatio.roundToNearestPixel((SCREEN_W / BASE_W) * size));
}

/** Scale a dp value proportionally to screen height. */
export function rh(size: number): number {
  return Math.round(PixelRatio.roundToNearestPixel((SCREEN_H / BASE_H) * size));
}

/**
 * Responsive font — scales with width, clamped to [min, max].
 * Defaults: min = size - 2, max = size + 4
 */
export function rf(size: number, min?: number, max?: number): number {
  const scaled = rw(size);
  return Math.min(Math.max(scaled, min ?? size - 2), max ?? size + 4);
}

/** Horizontal screen padding — tighter on small phones, wider on tablets. */
export function hp(): number {
  if (isSmallPhone) return 16;
  if (isTablet)     return 32;
  return 20;
}

/** Card internal padding. */
export function cp(): number {
  if (isSmallPhone) return 12;
  if (isTablet)     return 24;
  return 16;
}

/** Gap between sibling items. */
export function gap(base = 12): number {
  if (isSmallPhone) return Math.max(base - 4, 6);
  if (isTablet)     return base + 4;
  return base;
}

/** Primary button height. */
export function btnH(): number {
  if (isSmallPhone) return 48;
  if (isTablet)     return 58;
  return 52;
}

/** Icon size scaled to device. */
export function iconSz(base = 20): number {
  if (isSmallPhone) return Math.max(base - 2, 14);
  if (isTablet)     return base + 2;
  return base;
}

/** Width of a 2-column card given horizontal padding and gap. */
export function col2(gapSize = 12): number {
  return (SCREEN_W - hp() * 2 - gapSize) / 2;
}

/** Width of a 3-column card. */
export function col3(gapSize = 10): number {
  return (SCREEN_W - hp() * 2 - gapSize * 2) / 3;
}

export { SCREEN_W, SCREEN_H };
