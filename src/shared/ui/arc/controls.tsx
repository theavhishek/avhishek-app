import { useEffect, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import Animated, {
  FadeIn,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { triggerSelectionHaptic } from '@/shared/utils/actions';

import { ARC_EASE_IN_OUT, ARC_EASE_OUT, ArcPressable, ArcStatusDot } from './motion';

/**
 * UI-thread gliding segmented control (@uiarc Segmented control).
 * Measures tab bounds once via onLayout, then animates an absolutely positioned
 * lens pill on the UI thread with EASE_IN_OUT + selection haptic.
 */
export function ArcSegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { colors, isDark } = useTheme();
  const reduced = useReducedMotion();
  const [layouts, setLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const pillX = useSharedValue(0);
  const pillW = useSharedValue(0);
  const hasPlaced = useSharedValue(0);

  useEffect(() => {
    const l = layouts[value];
    if (!l) return;
    if (hasPlaced.get() === 0 || reduced) {
      pillX.set(l.x);
      pillW.set(l.width);
      hasPlaced.set(1);
    } else {
      pillX.set(withTiming(l.x, { duration: 220, easing: ARC_EASE_IN_OUT }));
      pillW.set(withTiming(l.width, { duration: 220, easing: ARC_EASE_IN_OUT }));
    }
  }, [value, layouts, reduced, pillX, pillW, hasPlaced]);

  const lensStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.get() }],
    width: pillW.get(),
    opacity: pillW.get() > 0 ? 1 : 0,
  }));

  const onTabLayout = (key: string) => (e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    setLayouts((prev) => {
      if (prev[key]?.x === x && prev[key]?.width === width) return prev;
      return { ...prev, [key]: { x, width } };
    });
  };

  return (
    <View
      style={[
        styles.segTrack,
        {
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(20,20,22,0.06)',
          borderColor: colors.border,
        },
      ]}
      accessibilityRole="tablist"
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.segLens,
          {
            backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
            borderColor: colors.glassBorder,
            boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.45)' : '0 2px 8px rgba(15,23,42,0.10)',
          },
          lensStyle,
        ]}
      />
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onLayout={onTabLayout(opt.key)}
            onPress={() => {
              if (!active) {
                void triggerSelectionHaptic();
                onChange(opt.key);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={styles.segTab}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.segLabel,
                {
                  color: active ? colors.text : colors.textSecondary,
                  fontFamily: active ? fontFamilies.sansSemi : fontFamilies.sansMedium,
                },
              ]}
            >
              {opt.label}
              {opt.count !== undefined ? ` (${opt.count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Animated horizontal filter chip group (@uiarc Chip group) with tactile press & haptic.
 */
export function ArcChipGroup<T extends string>({
  options,
  value,
  onChange,
  contentContainerStyle,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        { gap: spacing.sm, paddingHorizontal: spacing.lg },
        contentContainerStyle,
      ]}
    >
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <ArcPressable
            key={opt.key}
            onPress={() => {
              void triggerSelectionHaptic();
              onChange(opt.key);
            }}
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.accent : colors.glass,
                borderColor: active ? colors.accent : colors.borderStrong,
                boxShadow: active ? '0 4px 12px rgba(252,110,32,0.25)' : undefined,
              },
            ]}
          >
            <Text
              style={[styles.chipText, { color: active ? colors.accentInk : colors.textSecondary }]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </ArcPressable>
        );
      })}
    </ScrollView>
  );
}

/**
 * Animated disclosure accordion (@uiarc Accordion) with rotating chevron & smooth fade.
 */
export function ArcAccordion({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const rot = useSharedValue(open ? 180 : 0);

  useEffect(() => {
    rot.set(
      reduced ? (open ? 180 : 0) : withSpring(open ? 180 : 0, { duration: 260, dampingRatio: 0.9 }),
    );
  }, [open, reduced, rot]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot.get()}deg` }],
  }));

  return (
    <Animated.View layout={reduced ? undefined : LinearTransition.duration(200)}>
      <Pressable
        onPress={() => {
          void triggerSelectionHaptic();
          onToggle();
        }}
        style={styles.accHead}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.accTitle, { color: colors.text }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.accSub, { color: colors.textTertiary }]}>{subtitle}</Text>
          ) : null}
        </View>
        <Animated.View style={chevronStyle}>
          <ChevronDown size={18} color={colors.textSecondary} />
        </Animated.View>
      </Pressable>
      {open ? (
        <Animated.View
          entering={reduced ? undefined : FadeIn.duration(180).easing(ARC_EASE_OUT)}
          style={styles.accBody}
        >
          {children}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/**
 * Animated value readout (@uiarc Animated counter) with crisp tabular-nums
 * and subtle spring settle whenever totals recompute.
 */
export function ArcAnimatedCounter({
  value,
  style,
}: {
  value: string;
  style?: StyleProp<TextStyle>;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduced) return;
    opacity.set(0.65);
    scale.set(0.96);
    opacity.set(withTiming(1, { duration: 200, easing: ARC_EASE_OUT }));
    scale.set(withSpring(1, { duration: 260, dampingRatio: 0.85 }));
  }, [value, reduced, opacity, scale]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.Text selectable style={[{ fontVariant: ['tabular-nums'] }, style, animStyle]}>
      {value}
    </Animated.Text>
  );
}

/**
 * Animated allowance/cap meter (@uiarc Usage meter).
 * Uses percentage width on an absolutely positioned childless bar (zero sibling reflow).
 */
export function ArcUsageMeter({
  label,
  valueLabel,
  ratio,
  note,
  tone = 'accent',
}: {
  label: string;
  valueLabel: string;
  ratio: number; // 0..1+
  note?: string;
  tone?: 'accent' | 'success' | 'danger' | 'warning';
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, ratio));
  const fill = useSharedValue(clamped);

  useEffect(() => {
    fill.set(reduced ? clamped : withTiming(clamped, { duration: 360, easing: ARC_EASE_OUT }));
  }, [clamped, reduced, fill]);

  const fillColor =
    tone === 'success'
      ? colors.success
      : tone === 'danger'
        ? colors.danger
        : tone === 'warning'
          ? colors.warning
          : colors.accent;

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(fill.get() * 1000) / 10}%`,
  }));

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.meterHead}>
        <Text style={[styles.meterLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.meterValue, { color: colors.text }]}>{valueLabel}</Text>
      </View>
      <View style={[styles.meterTrack, { backgroundColor: colors.surfaceMuted }]}>
        <Animated.View style={[styles.meterFill, { backgroundColor: fillColor }, barStyle]} />
      </View>
      {note ? <Text style={[styles.meterNote, { color: colors.textTertiary }]}>{note}</Text> : null}
    </View>
  );
}

/**
 * Proportional horizontal split bar (@uiarc Split bar) for Loan EMI / reward breakdown.
 */
export function ArcSplitBar({
  segments,
  height = 10,
}: {
  segments: { label: string; value: number; color: string }[];
  height?: number;
}) {
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  return (
    <View style={[styles.splitTrack, { height, borderRadius: height / 2 }]}>
      {segments
        .filter((s) => s.value > 0)
        .map((s) => (
          <View
            key={s.label}
            style={{
              flex: Math.max(0.02, s.value / total),
              height,
              backgroundColor: s.color,
            }}
          />
        ))}
    </View>
  );
}

/**
 * High-signal frosted alert banner (@uiarc Announcement bar).
 */
export function ArcAnnouncementBar({
  tag,
  date,
  title,
  onPress,
  tone = 'danger',
}: {
  tag: string;
  date?: string;
  title: string;
  onPress: () => void;
  tone?: 'danger' | 'accent' | 'info';
}) {
  const { colors } = useTheme();
  const fg = tone === 'danger' ? colors.danger : tone === 'info' ? colors.info : colors.accentText;
  const bg =
    tone === 'danger' ? colors.dangerSoft : tone === 'info' ? colors.infoSoft : colors.accentSoft;

  return (
    <ArcPressable
      onPress={onPress}
      haptic
      accessibilityRole="button"
      accessibilityLabel={`${tag}: ${title}`}
      style={[
        styles.banner,
        {
          backgroundColor: bg,
          borderColor: colors.glassBorder,
        },
      ]}
    >
      <ArcStatusDot color={fg} size={7} pulse />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.bannerMeta}>
          <Text style={[styles.bannerTag, { color: fg, flex: 1 }]} numberOfLines={1}>
            {tag}
          </Text>
          {date ? (
            <Text style={[styles.bannerDate, { color: fg, flexShrink: 0 }]} numberOfLines={1}>
              {date}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.bannerTitle, { color: colors.text }]} numberOfLines={2}>
          {title}
        </Text>
      </View>
      <ChevronRight size={17} color={colors.textSecondary} />
    </ArcPressable>
  );
}

/**
 * Connected vertical timeline (@uiarc Timeline) for upcoming card changes & escalation order.
 */
export function ArcTimelineItem({
  dotColor,
  isLast,
  children,
}: {
  dotColor: string;
  isLast: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.tlRow}>
      <View style={styles.tlRailCol}>
        <View style={[styles.tlNode, { backgroundColor: dotColor }]} />
        {!isLast ? (
          <View style={[styles.tlLine, { backgroundColor: colors.borderStrong }]} />
        ) : null}
      </View>
      <View style={{ flex: 1, paddingBottom: isLast ? 0 : spacing.md }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  segTrack: {
    flexDirection: 'row',
    position: 'relative',
    padding: 3,
    borderRadius: radius.md + 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  segLens: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 0,
    borderRadius: radius.md - 1,
    borderWidth: StyleSheet.hairlineWidth,
  },
  segTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.md - 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segLabel: {
    fontSize: 13,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 13,
  },
  accHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    minHeight: 54,
  },
  accTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 15,
  },
  accSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
  },
  accBody: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  meterHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  meterLabel: {
    flex: 1,
    flexShrink: 1,
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12.5,
  },
  meterValue: {
    flexShrink: 0,
    fontFamily: fontFamilies.monoSemi,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  meterTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  meterFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 4,
  },
  meterNote: {
    fontFamily: fontFamilies.sans,
    fontSize: 11.5,
    lineHeight: 16,
  },
  splitTrack: {
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  bannerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  bannerTag: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
  bannerDate: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 10.5,
  },
  bannerTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 13.5,
    lineHeight: 18,
  },
  tlRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  tlRailCol: {
    width: 14,
    alignItems: 'center',
  },
  tlNode: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginTop: 5,
  },
  tlLine: {
    width: 1.5,
    flex: 1,
    marginTop: 4,
    borderRadius: 1,
  },
});
