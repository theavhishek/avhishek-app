import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { useTheme } from '../theme';
import { fontFamilies, spacing } from '../theme/tokens';

export interface DonutSlice {
  label: string;
  value: number;
  displayValue: string;
  color: string;
}

/**
 * Accessible native SVG donut chart with mandatory numeric legend.
 * Never relies on color alone — every slice shows label, amount, and share %.
 */
export function DonutBreakdown({
  slices,
  centerLabel,
  centerValue,
  size = 132,
}: {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  size?: number;
}) {
  const { colors } = useTheme();
  const total = slices.reduce((sum, s) => sum + Math.max(0, s.value), 0) || 1;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const arcs = slices
    .filter((s) => s.value > 0)
    .reduce<{ slice: DonutSlice; dash: number; offset: number }[]>((acc, slice) => {
      const prev = acc[acc.length - 1];
      const offset = prev ? prev.offset + prev.dash : 0;
      const dash = (slice.value / total) * circumference;
      acc.push({ slice, dash, offset });
      return acc;
    }, []);

  return (
    <View style={styles.row}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={colors.surfaceMuted}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {arcs.map(({ slice: s, dash, offset }) => (
              <Circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={s.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            ))}
          </G>
        </Svg>
        <View style={styles.center}>
          <Text style={[styles.centerLabel, { color: colors.textTertiary }]}>{centerLabel}</Text>
          <Text
            style={[styles.centerValue, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {centerValue}
          </Text>
        </View>
      </View>

      <View style={styles.legend}>
        {slices.map((s) => {
          const pct = Math.round((Math.max(0, s.value) / total) * 100);
          return (
            <View key={s.label} style={styles.legendRow}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                  {s.label} ({pct}%)
                </Text>
                <Text style={[styles.legendVal, { color: colors.text }]}>{s.displayValue}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  centerLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  centerValue: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  legend: {
    flex: 1,
    gap: spacing.md,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendLabel: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
  },
  legendVal: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
});
