import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '@/shared/theme';
import { radius } from '@/shared/theme/tokens';

let cachedGlassSupport: boolean | null = null;
function supportsNativeLiquidGlass(): boolean {
  if (Platform.OS !== 'ios') return false;
  if (cachedGlassSupport === null) {
    try {
      cachedGlassSupport = Boolean(isLiquidGlassAvailable() && isGlassEffectAPIAvailable());
    } catch {
      cachedGlassSupport = false;
    }
  }
  return cachedGlassSupport;
}

/**
 * Adaptive Liquid Glass surface inspired by @uiarc & iOS 26 / Android Material frosted depth:
 * - iOS 26+: native `GlassView` (with both availability guards).
 * - Android 12+ / older iOS / Web: static `BlurView` + translucent tint + diagonal specular
 *   `LinearGradient` sheen + luminous hairline rim border (never animating blur intensity!).
 * - Respects system Reduce Transparency by falling back to a crisp solid surface.
 */
export function GlassSurface({
  children,
  style,
  intensity = 55,
  borderRadius = radius.lg,
  strong = false,
  interactive = false,
  showSheen = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  borderRadius?: number;
  strong?: boolean;
  interactive?: boolean;
  showSheen?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (typeof AccessibilityInfo.isReduceTransparencyEnabled !== 'function') return;
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((val) => {
        if (mounted) setReduceTransparency(Boolean(val));
      })
      .catch(() => {});
    const sub =
      typeof AccessibilityInfo.addEventListener === 'function'
        ? AccessibilityInfo.addEventListener('reduceTransparencyChanged', (val) => {
            setReduceTransparency(Boolean(val));
          })
        : null;
    return () => {
      mounted = false;
      sub?.remove();
    };
  }, []);

  if (reduceTransparency) {
    return (
      <View
        style={[
          {
            borderRadius,
            backgroundColor: strong ? colors.surfaceElevated : colors.surface,
            borderColor: colors.borderStrong,
            borderWidth: StyleSheet.hairlineWidth,
          },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  if (supportsNativeLiquidGlass()) {
    return (
      <GlassView
        isInteractive={interactive}
        style={[
          {
            borderRadius,
            borderCurve: 'continuous',
          },
          style,
        ]}
      >
        {children}
      </GlassView>
    );
  }

  const baseTint = strong ? colors.glassStrong : colors.glass;
  const webBlurStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(22px) saturate(165%)',
          WebkitBackdropFilter: 'blur(22px) saturate(165%)',
        } as ViewStyle)
      : null;

  return (
    <View
      style={[
        {
          borderRadius,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.glassBorder,
          boxShadow: isDark
            ? '0 10px 30px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
            : '0 8px 24px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
        },
        webBlurStyle,
        style,
      ]}
    >
      {Platform.OS !== 'web' ? (
        <BlurView
          tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
          intensity={intensity}
          blurMethod="dimezisBlurViewSdk31Plus"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: baseTint }]} />
      {showSheen ? (
        <LinearGradient
          pointerEvents="none"
          colors={
            isDark
              ? ['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.0)']
              : ['rgba(255,255,255,0.65)', 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.0)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[
          styles.specularTop,
          { backgroundColor: colors.glassSpecularTop, opacity: isDark ? 0.55 : 0.9 },
        ]}
      />
      {children}
    </View>
  );
}

/**
 * Calm editorial ambient glow behind frosted glass surfaces (strictly low-opacity
 * brand warm-orange & cool-slate accents — never generic rainbow gradients).
 */
export function AmbientBackdrop({ height = 340 }: { height?: number }) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={[styles.ambientWrap, { height }]}>
      <LinearGradient
        colors={[colors.ambientA, 'transparent']}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 0.95 }}
        style={[styles.orb, styles.orbLeft]}
      />
      <LinearGradient
        colors={[colors.ambientB, 'transparent']}
        start={{ x: 0.9, y: 0.05 }}
        end={{ x: 0.2, y: 0.95 }}
        style={[styles.orb, styles.orbRight]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: StyleSheet.hairlineWidth,
  },
  ambientWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbLeft: {
    top: -110,
    left: -90,
    width: 300,
    height: 300,
  },
  orbRight: {
    top: -60,
    right: -110,
    width: 280,
    height: 280,
  },
});
