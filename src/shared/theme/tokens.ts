/**
 * Centralised Avhishek design tokens.
 *
 * Brand identity grounded in https://avhishek.in:
 * - Light canvas #FAFAFA, Dark canvas #0A0B0C
 * - Signal Orange accent #FC6E20 (AA/AAA verified: #0A0B0C ink on #FC6E20 is ~7.0:1;
 *   accessible orange text on light uses #B94506 (~5.6:1), on dark uses #FF8A4C (~7.8:1))
 * - Typography: Bricolage Grotesque (headings + ₹), Geist (UI/body), Geist Mono (tabular data)
 */

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedScheme = 'light' | 'dark';
export type ReadingScale = 'small' | 'default' | 'large';

export interface ThemeColors {
  scheme: ResolvedScheme;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentInk: string;
  accentText: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  tabBar: string;
  ripple: string;
  skeleton: string;
  scrim: string;
}

export const lightColors: ThemeColors = {
  scheme: 'light',
  background: '#FAFAFA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F2F4',
  text: '#141416',
  textSecondary: '#4E525A',
  textTertiary: '#666B75',
  border: 'rgba(20, 20, 22, 0.08)',
  borderStrong: 'rgba(20, 20, 22, 0.16)',
  accent: '#FC6E20',
  accentInk: '#0A0B0C',
  accentText: '#B94506',
  accentSoft: 'rgba(252, 110, 32, 0.12)',
  danger: '#C81E1E',
  dangerSoft: 'rgba(220, 38, 38, 0.10)',
  success: '#157347',
  successSoft: 'rgba(21, 128, 61, 0.10)',
  warning: '#9A4D06',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  info: '#075985',
  infoSoft: 'rgba(14, 165, 233, 0.11)',
  tabBar: '#FFFFFF',
  ripple: 'rgba(20, 20, 22, 0.08)',
  skeleton: '#E8E9EC',
  scrim: 'rgba(10, 11, 12, 0.45)',
};

export const darkColors: ThemeColors = {
  scheme: 'dark',
  background: '#0A0B0C',
  surface: '#141619',
  surfaceElevated: '#1C1E22',
  surfaceMuted: '#23262B',
  text: '#F4F4F6',
  textSecondary: '#B3B8C2',
  textTertiary: '#8E95A2',
  border: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.18)',
  accent: '#FC6E20',
  accentInk: '#0A0B0C',
  accentText: '#FF9257',
  accentSoft: 'rgba(252, 110, 32, 0.16)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.15)',
  success: '#4ADE80',
  successSoft: 'rgba(74, 222, 128, 0.14)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.15)',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.14)',
  tabBar: '#101214',
  ripple: 'rgba(255, 255, 255, 0.10)',
  skeleton: '#202328',
  scrim: 'rgba(0, 0, 0, 0.65)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 9999,
} as const;

export const fontFamilies = {
  display: 'BricolageGrotesque_700Bold',
  displaySemi: 'BricolageGrotesque_600SemiBold',
  displayExtra: 'BricolageGrotesque_800ExtraBold',
  sans: 'Geist_400Regular',
  sansMedium: 'Geist_500Medium',
  sansSemi: 'Geist_600SemiBold',
  sansBold: 'Geist_700Bold',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
  monoSemi: 'GeistMono_600SemiBold',
} as const;

export const READING_SCALE_MULTIPLIER: Record<ReadingScale, number> = {
  small: 0.92,
  default: 1,
  large: 1.15,
};
