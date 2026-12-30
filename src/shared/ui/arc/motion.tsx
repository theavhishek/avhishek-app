import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Copy } from 'lucide-react-native';
import Animated, {
  Easing,
  FadeInDown,
  ReduceMotion,
  cancelAnimation,
  cubicBezier,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { copyToClipboard, triggerLightHaptic } from '@/shared/utils/actions';

export const ARC_EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const ARC_EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const ARC_CSS_EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

/**
 * Tactile press scale (120ms, 0.97 scale) following expo-animation rules.
 * Runs via Reanimated CSS transition without touching the JS thread per frame.
 */
export function ArcPressable({
  children,
  onPress,
  style,
  containerStyle,
  scaleTo = 0.97,
  haptic = false,
  disabled = false,
  ...rest
}: PressableProps & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: boolean;
}) {
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      style={containerStyle}
      pressRetentionOffset={16}
      onPressIn={(e) => {
        setPressed(true);
        if (haptic && !disabled) {
          void triggerLightHaptic();
        }
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        rest.onPressOut?.(e);
      }}
      onPress={onPress}
    >
      <Animated.View
        style={[
          style,
          {
            transform: [{ scale: pressed && !reduced ? scaleTo : 1 }],
            opacity: disabled ? 0.5 : pressed ? 0.92 : 1,
            transitionProperty: reduced ? 'opacity' : ['transform', 'opacity'],
            transitionDuration: '120ms',
            transitionTimingFunction: ARC_CSS_EASE_OUT,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Arc-inspired primary / glass / outline button with crisp specular rim & haptic feedback.
 */
export function ArcButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  style,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'glass' | 'secondary' | 'outline';
  icon?: ReactNode;
  style?: ViewStyle;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const { colors, isDark } = useTheme();
  const bg =
    variant === 'primary'
      ? colors.accent
      : variant === 'glass'
        ? colors.glassStrong
        : variant === 'secondary'
          ? colors.surfaceMuted
          : 'transparent';
  const fg = variant === 'primary' ? colors.accentInk : colors.text;
  const borderColor =
    variant === 'glass'
      ? colors.glassBorder
      : variant === 'outline'
        ? colors.borderStrong
        : 'transparent';

  return (
    <ArcPressable
      onPress={onPress}
      disabled={disabled}
      haptic={variant === 'primary'}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled }}
      style={[
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'glass' || variant === 'outline' ? 1 : 0,
          overflow: 'hidden',
          boxShadow:
            variant === 'primary'
              ? '0 6px 18px rgba(252, 110, 32, 0.28)'
              : variant === 'glass'
                ? isDark
                  ? '0 4px 14px rgba(0, 0, 0, 0.32)'
                  : '0 4px 12px rgba(15, 23, 42, 0.06)'
                : undefined,
        },
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {icon}
      <Text style={[styles.buttonText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </ArcPressable>
  );
}

/**
 * Staggered mount reveal for NON-virtualized editorial sections (never inside FlatList rows).
 */
export function ArcSectionReveal({
  children,
  index = 0,
  style,
}: {
  children: ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const entering = useMemo(
    () =>
      reduced
        ? undefined
        : FadeInDown.duration(280)
            .delay(Math.min(index, 6) * 42)
            .easing(ARC_EASE_OUT)
            .reduceMotion(ReduceMotion.System),
    [index, reduced],
  );
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}

/**
 * Calm pulsing status dot (@uiarc Status dot) for live drops, sync, and breaking alerts.
 */
export function ArcStatusDot({
  color,
  size = 7,
  pulse = true,
}: {
  color: string;
  size?: number;
  pulse?: boolean;
}) {
  const reduced = useReducedMotion();
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.55);

  useEffect(() => {
    if (!pulse || reduced) {
      ringScale.set(1);
      ringOpacity.set(0);
      return;
    }
    ringScale.set(
      withRepeat(
        withSequence(
          withTiming(2.15, { duration: 1200, easing: ARC_EASE_OUT }),
          withTiming(1, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    ringOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0, { duration: 1200, easing: ARC_EASE_OUT }),
          withTiming(0.55, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    return () => {
      cancelAnimation(ringScale);
      cancelAnimation(ringOpacity);
    };
  }, [pulse, reduced, ringScale, ringOpacity]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.get() }],
    opacity: ringOpacity.get(),
  }));

  return (
    <View
      style={{ width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
          haloStyle,
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/**
 * Copy button with spring check morph (@uiarc Copy button).
 */
export function ArcCopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  onCopied,
  compact = false,
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  onCopied?: (value: string) => void;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);
  const pop = useSharedValue(1);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.get() }],
  }));

  const handlePress = async () => {
    const ok = await copyToClipboard(value);
    if (!ok) return;
    setCopied(true);
    pop.set(
      withSequence(
        withSpring(1.22, { duration: 180, dampingRatio: 0.65 }),
        withSpring(1, { duration: 220, dampingRatio: 0.8 }),
      ),
    );
    onCopied?.(value);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ArcPressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={copied ? copiedLabel : `${label} ${value}`}
      style={[
        compact ? styles.copyCompact : styles.copyPill,
        {
          backgroundColor: copied ? colors.successSoft : colors.surfaceMuted,
          borderColor: copied ? colors.success : colors.border,
        },
      ]}
    >
      <Animated.View style={iconStyle}>
        {copied ? (
          <Check size={compact ? 14 : 15} color={colors.success} strokeWidth={2.4} />
        ) : (
          <Copy size={compact ? 14 : 15} color={colors.text} strokeWidth={2} />
        )}
      </Animated.View>
      {!compact ? (
        <Text style={[styles.copyText, { color: copied ? colors.success : colors.text }]}>
          {copied ? copiedLabel : label}
        </Text>
      ) : null}
    </ArcPressable>
  );
}

/**
 * Calm shimmering skeleton loader (@uiarc Skeleton).
 */
export function ArcSkeleton({
  width = '100%',
  height = 16,
  borderRadius = radius.sm,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  const reduced = useReducedMotion();
  const shift = useSharedValue(-1);

  useEffect(() => {
    if (reduced) return;
    shift.set(withRepeat(withTiming(1, { duration: 1300, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(shift);
  }, [reduced, shift]);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shift.get() * 220 }],
  }));

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.skeleton,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {!reduced ? (
        <Animated.View style={[StyleSheet.absoluteFill, sweepStyle]}>
          <LinearGradient
            colors={[
              'transparent',
              isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.55)',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ width: 160, height: '100%' }}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: radius.md + 2,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttonText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 15,
    letterSpacing: -0.1,
  },
  copyPill: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copyCompact: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 12.5,
  },
});
