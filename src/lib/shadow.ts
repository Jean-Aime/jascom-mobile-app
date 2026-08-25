/**
 * Cross-platform shadow helper.
 *
 * React Native Web 0.20+ deprecates shadowColor/shadowOpacity/shadowRadius/shadowOffset
 * in favour of the CSS `boxShadow` property. This helper emits both styles so the
 * component works correctly on every platform.
 *
 * Usage:
 *   import { shadow } from '@/src/lib/shadow';
 *   <View style={[styles.card, shadow(4)]} />
 *   <View style={[styles.card, shadow(4, '#000', 0.12)]} />
 *   <View style={[styles.card, shadow({ blur: 8, color: '#0F172A', opacity: 0.06, offsetY: 2 })]} />
 */

import { Platform, type ViewStyle } from 'react-native';

type ShadowPreset = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface ShadowOptions {
  /** Blur radius (maps to shadowRadius on native, blur in boxShadow). */
  blur?: number;
  /** Offset Y (negative = upward). Maps to shadowOffset.height. */
  offsetY?: number;
  /** Offset X. Maps to shadowOffset.width. */
  offsetX?: number;
  /** Shadow colour hex (without alpha). */
  color?: string;
  /** Opacity 0-1. */
  opacity?: number;
  /** Elevation for Android. */
  elevation?: number;
}

const PRESETS: Record<ShadowPreset, Required<ShadowOptions>> = {
  sm:  { blur: 4,  offsetY: 1, offsetX: 0, color: '#0F172A', opacity: 0.05, elevation: 2 },
  md:  { blur: 8,  offsetY: 2, offsetX: 0, color: '#0F172A', opacity: 0.06, elevation: 4 },
  lg:  { blur: 16, offsetY: 4, offsetX: 0, color: '#0F172A', opacity: 0.08, elevation: 8 },
  xl:  { blur: 24, offsetY: 8, offsetX: 0, color: '#000000', opacity: 0.15, elevation: 12 },
  '2xl': { blur: 32, offsetY: 0, offsetX: 0, color: '#000000', opacity: 0.18, elevation: 16 },
};

function hexToRgb(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function toBoxShadow(opts: Required<ShadowOptions>): string {
  const { blur, offsetY, offsetX, color, opacity } = opts;
  return `${offsetX}px ${offsetY}px ${blur}px rgba(${hexToRgb(color)}, ${opacity})`;
}

function toNativeShadow(opts: Required<ShadowOptions>): ViewStyle {
  return {
    shadowColor: opts.color,
    shadowOpacity: opts.opacity,
    shadowRadius: opts.blur,
    shadowOffset: { width: opts.offsetX, height: opts.offsetY },
    elevation: opts.elevation,
  };
}

export function shadow(preset: ShadowPreset): ViewStyle;
export function shadow(options: ShadowOptions): ViewStyle;
export function shadow(
  presetOrOptions: ShadowPreset | ShadowOptions,
): ViewStyle {
  const opts: Required<ShadowOptions> =
    typeof presetOrOptions === 'string'
      ? PRESETS[presetOrOptions]
      : { ...PRESETS.sm, ...presetOrOptions };

  if (Platform.OS === 'web') {
    return {
      boxShadow: toBoxShadow(opts),
    } as unknown as ViewStyle;
  }

  return toNativeShadow(opts);
}

/**
 * Convenience: convert old-style shadow props to cross-platform.
 * Usage: shadow({ blur: 8, color: '#000', opacity: 0.12, offsetY: 2 })
 */
export default shadow;
