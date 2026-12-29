import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../theme';
import { fontFamilies, radius, spacing } from '../theme/tokens';

export type BadgeTone = 'neutral' | 'accent' | 'danger' | 'success' | 'warning' | 'info';

export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const { colors } = useTheme();
  const map: Record<BadgeTone, { bg: string; fg: string }> = {
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
    accent: { bg: colors.accentSoft, fg: colors.accentText },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    info: { bg: colors.infoSoft, fg: colors.info },
  };
  const palette = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function BrandWordmark({ size = 21 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={styles.wordmarkRow}
      accessible
      accessibilityRole="header"
      accessibilityLabel="Avhishek"
    >
      <Text
        style={{
          fontFamily: fontFamilies.display,
          fontSize: size,
          letterSpacing: -0.6,
          color: colors.text,
          includeFontPadding: false,
        }}
      >
        avhishek
      </Text>
      <View
        style={{
          width: Math.max(5, Math.round(size * 0.24)),
          height: Math.max(5, Math.round(size * 0.24)),
          borderRadius: 2,
          backgroundColor: colors.accent,
          marginLeft: 2,
          marginBottom: Math.round(size * 0.16),
        }}
      />
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  meta,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  meta?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.sectionTitle, { color: colors.text }]} accessibilityRole="header">
          {title}
        </Text>
        {meta ? (
          <Text style={[styles.sectionMeta, { color: colors.textTertiary }]}>{meta}</Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          android_ripple={{ color: colors.ripple, borderless: true }}
          style={styles.sectionAction}
          accessibilityRole="button"
          accessibilityLabel={`${actionLabel} ${title}`}
        >
          <Text style={[styles.sectionActionText, { color: colors.accentText }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ActionButton({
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
  variant?: 'primary' | 'secondary' | 'outline';
  icon?: ReactNode;
  style?: ViewStyle;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const bg =
    variant === 'primary'
      ? colors.accent
      : variant === 'secondary'
        ? colors.surfaceMuted
        : 'transparent';
  const fg = variant === 'primary' ? colors.accentInk : colors.text;
  const borderColor = variant === 'outline' ? colors.borderStrong : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      android_ripple={{
        color: variant === 'primary' ? 'rgba(10,11,12,0.14)' : colors.ripple,
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
        },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.buttonText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconTapButton({
  children,
  accessibilityLabel,
  onPress,
  style,
  ...rest
}: PressableProps & { children: ReactNode; accessibilityLabel: string; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.ripple, borderless: true, radius: 24 }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.iconBtn, style]}
      {...rest}
    >
      {children}
    </Pressable>
  );
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.segmentTrack,
        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
      ]}
      accessibilityRole="tablist"
    >
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              styles.segmentTab,
              active && {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                borderWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.segmentLabel,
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

export function Hairline() {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.emptyMsg, { color: colors.textSecondary }]}>{message}</Text>
      {actionLabel && onAction ? (
        <ActionButton label={actionLabel} onPress={onAction} variant="outline" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.xs + 2,
  },
  badgeText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamilies.display,
    fontSize: 20,
    letterSpacing: -0.35,
  },
  sectionMeta: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
  },
  sectionAction: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  sectionActionText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 13,
  },
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttonText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 15,
  },
  iconBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  segmentTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  segmentTab: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.sm + 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentLabel: {
    fontSize: 13,
  },
  empty: {
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyTitle: {
    fontFamily: fontFamilies.displaySemi,
    fontSize: 18,
    textAlign: 'center',
  },
  emptyMsg: {
    fontFamily: fontFamilies.sans,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
