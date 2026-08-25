/**
 * JACOM CONNECT — Design Tokens
 * ================================
 * Centralized design constants for consistent UI across all pages.
 *
 * Usage:
 *   import { colors, spacing, typography, shadows, layout } from '@/src/styles/tokens';
 *   <View style={{ backgroundColor: colors.bg, padding: spacing.md, borderRadius: layout.cardRadius }}>
 */

import { Platform } from 'react-native';

// ═══════════════════════════════════════════════════════════════════════════════
// COLORS
// ═══════════════════════════════════════════════════════════════════════════════

export const colors = {
  // ── Backgrounds ──
  bg:         '#F8FAFC',
  bgCard:     '#FFFFFF',
  bgSubtle:   '#F1F5F9',
  bgMuted:    '#F8FAFC',

  // ── Borders ──
  border:     '#E2E8F0',
  borderLight:'#F1F5F9',
  borderFocus:'#3B82F6',

  // ── Text ──
  textPrimary:   '#0F172A',
  textSecondary: '#374151',
  textMuted:     '#64748B',
  textPlaceholder:'#94A3B8',
  textInverse:   '#FFFFFF',
  textLink:      '#2563EB',

  // ── Primary (Blue) ──
  primary:      '#2563EB',
  primaryDark:  '#1D4ED8',
  primaryLight: '#EFF6FF',
  primaryBorder:'#DBEAFE',

  // ── Success (Green) ──
  success:      '#22C55E',
  successDark:  '#15803D',
  successLight: '#F0FDF4',
  successBorder:'#BBF7D0',

  // ── Warning (Amber) ──
  warning:      '#F59E0B',
  warningDark:  '#B45309',
  warningLight: '#FFFBEB',
  warningBorder:'#FDE68A',

  // ── Danger (Red) ──
  danger:       '#EF4444',
  dangerDark:   '#DC2626',
  dangerLight:  '#FEF2F2',
  dangerBorder: '#FECACA',

  // ── Info (Teal) ──
  info:         '#0D9488',
  infoDark:     '#0F766E',
  infoLight:    '#F0FDFA',
  infoBorder:   '#99F6E4',

  // ── Accent (Purple) ──
  accent:       '#8B5CF6',
  accentDark:   '#6D28D9',
  accentLight:  '#F5F3FF',
  accentBorder: '#DDD6FE',

  // ── Neutral ──
  neutral:      '#64748B',
  neutralDark:  '#475569',
  neutralLight: '#F1F5F9',

  // ── Verified ──
  verified:     '#22C55E',
  verifiedLight:'#F0FDF4',
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// SPACING
// ═══════════════════════════════════════════════════════════════════════════════

export const spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  20,
  xxl: 24,
  '3xl': 32,
  '4xl': 40,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// TYPOGRAPHY
// ═══════════════════════════════════════════════════════════════════════════════

export const typography = {
  // ── Sizes ──
  size: {
    xs:    11,
    sm:    12,
    base:  13,
    md:    14,
    lg:    15,
    xl:    17,
    '2xl': 20,
    '3xl': 24,
    '4xl': 28,
  },

  // ── Weights ──
  weight: {
    regular:  '400' as const,
    medium:   '500' as const,
    semibold: '600' as const,
    bold:     '700' as const,
    extrabold:'800' as const,
  },

  // ── Line heights ──
  lineHeight: {
    tight:   1.2,
    snug:    1.4,
    normal:  1.5,
    relaxed: 1.6,
  },
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// BORDER RADIUS
// ═══════════════════════════════════════════════════════════════════════════════

export const radii = {
  sm:   8,
  md:   10,
  lg:   12,
  xl:   14,
  '2xl': 16,
  '3xl': 18,
  pill: 20,
  full: 9999,
  buttonRadius: 14,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// SHADOWS
// ═══════════════════════════════════════════════════════════════════════════════

function hexToRgb(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

interface ShadowOpts {
  blur: number;
  offsetY: number;
  color?: string;
  opacity?: number;
  elevation?: number;
}

function makeShadow(opts: ShadowOpts) {
  const color = opts.color ?? '#0F172A';
  const opacity = opts.opacity ?? 0.05;
  if (Platform.OS === 'web') {
    return { boxShadow: `0px ${opts.offsetY}px ${opts.blur}px rgba(${hexToRgb(color)}, ${opacity})` } as any;
  }
  return {
    shadowColor: color,
    shadowOpacity: opacity,
    shadowRadius: opts.blur,
    shadowOffset: { width: 0, height: opts.offsetY },
    elevation: opts.elevation ?? 2,
  };
}

export const shadows = {
  /** Subtle card shadow — default for most cards */
  card:    makeShadow({ blur: 10, offsetY: 2, opacity: 0.05, elevation: 2 }),
  /** Medium shadow — for elevated elements */
  medium:  makeShadow({ blur: 12, offsetY: -2, opacity: 0.08, elevation: 4 }),
  /** Strong shadow — for modals, sheets */
  strong:  makeShadow({ blur: 20, offsetY: 8, opacity: 0.12, elevation: 8 }),
  /** Tab bar shadow — upward */
  tabBar:  makeShadow({ blur: 12, offsetY: -2, opacity: 0.08, elevation: 8 }),
  /** Button press shadow */
  button:  makeShadow({ blur: 8, offsetY: 2, opacity: 0.15, elevation: 3 }),
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// LAYOUT
// ═══════════════════════════════════════════════════════════════════════════════

export const layout = {
  cardRadius:   16,
  buttonRadius: 14,
  chipRadius:   20,
  inputRadius:  12,
  iconRadius:   12,
  avatarRadius: 14,
  headerHeight: 56,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// STATUS COLORS (for consistent status badges across the app)
// ═══════════════════════════════════════════════════════════════════════════════

export const statusColors = {
  open:   { dot: '#22C55E', bg: '#F0FDF4', text: '#15803D' },
  draft:  { dot: '#64748B', bg: '#F1F5F9', text: '#475569' },
  closed: { dot: '#EF4444', bg: '#FEF2F2', text: '#DC2626' },
  filled: { dot: '#F59E0B', bg: '#FFFBEB', text: '#B45309' },

  // Application pipeline
  submitted:   { dot: '#3B82F6', bg: '#EFF6FF', text: '#1D4ED8' },
  reviewed:    { dot: '#64748B', bg: '#F1F5F9', text: '#334155' },
  shortlisted: { dot: '#8B5CF6', bg: '#F5F3FF', text: '#6D28D9' },
  interview:   { dot: '#0EA5E9', bg: '#F0F9FF', text: '#0369A1' },
  offered:     { dot: '#22C55E', bg: '#F0FDF4', text: '#15803D' },
  rejected:    { dot: '#EF4444', bg: '#FEF2F2', text: '#DC2626' },
  withdrawn:   { dot: '#94A3B8', bg: '#F8FAFC', text: '#475569' },

  // Verification
  unverified: { dot: '#64748B', bg: '#F1F5F9', text: '#334155' },
  pending:    { dot: '#F59E0B', bg: '#FFFBEB', text: '#B45309' },
  verified:   { dot: '#22C55E', bg: '#F0FDF4', text: '#15803D' },

  // Interviews
  scheduled: { dot: '#3B82F6', bg: '#EFF6FF', text: '#1D4ED8' },
  completed: { dot: '#22C55E', bg: '#F0FDF4', text: '#15803D' },
  cancelled: { dot: '#EF4444', bg: '#FEF2F2', text: '#DC2626' },
  no_show:   { dot: '#F59E0B', bg: '#FFFBEB', text: '#B45309' },
} as const;
