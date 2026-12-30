import { useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Calculator } from 'lucide-react-native';

import { type CardCalcSpec } from '@/features/calculators/core/card-calcs';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { ArcAnimatedCounter, ArcPressable, ArcUsageMeter, GlassSurface } from '@/shared/ui/arc';
import { triggerSelectionHaptic } from '@/shared/utils/actions';

/**
 * Native interactive per-card reward estimator embedded right inside Card Review detail.
 * Replaces external website calculator redirects with Liquid Glass + Arc live meters.
 */
export function CardRewardCalculator({ spec }: { spec: CardCalcSpec }) {
  const { colors } = useTheme();
  const [textValues, setTextValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(spec.fields.map((f) => [f.key, String(f.defaultValue)])),
  );
  const [toggled, setToggled] = useState(Boolean(spec.toggleDefault));
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const numericValues = useMemo(
    () =>
      Object.fromEntries(
        spec.fields.map((f) => [
          f.key,
          Number.parseFloat((textValues[f.key] ?? '').replace(/[^\d.]/g, '')) || 0,
        ]),
      ),
    [spec.fields, textValues],
  );

  const result = useMemo(
    () => spec.compute(numericValues, toggled),
    [spec, numericValues, toggled],
  );

  const applyPreset = (label: string, vals: Record<string, number>) => {
    void triggerSelectionHaptic();
    setActivePreset(label);
    setTextValues(Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, String(v)])));
  };

  return (
    <GlassSurface borderRadius={radius.xl} style={styles.wrap}>
      <View style={styles.inner}>
        <View style={styles.header}>
          <View style={[styles.iconBadge, { backgroundColor: colors.accentSoft }]}>
            <Calculator size={16} color={colors.accentText} />
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>{spec.title}</Text>
            <Text style={[styles.sub, { color: colors.textTertiary }]}>{spec.subtitle}</Text>
          </View>
        </View>

        {/* Result readout */}
        <View
          style={[
            styles.resultBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.resLabel, { color: colors.textTertiary }]}>
            {result.headlineLabel.toUpperCase()}
          </Text>
          <ArcAnimatedCounter
            value={result.headlineValue}
            style={[styles.resHero, { color: colors.text }]}
          />
          <View style={styles.metaGrid}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.metaLbl, { color: colors.textTertiary }]}>
                {result.secondaryLabel}
              </Text>
              <Text style={[styles.metaVal, { color: colors.accentText }]}>
                {result.secondaryValue}
              </Text>
            </View>
            {result.compareLabel && result.compareValue ? (
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text style={[styles.metaLbl, { color: colors.textTertiary }]}>
                  {result.compareLabel}
                </Text>
                <Text style={[styles.metaVal, { color: colors.text }]}>{result.compareValue}</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.verdict, { color: colors.textSecondary }]}>{result.verdict}</Text>
        </View>

        {/* Preset chips */}
        {spec.presets.length > 0 ? (
          <View style={styles.presetRow}>
            {spec.presets.map((p) => {
              const active = activePreset === p.label;
              return (
                <ArcPressable
                  key={p.label}
                  onPress={() => applyPreset(p.label, p.values)}
                  scaleTo={0.95}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: active ? colors.accent : colors.surfaceMuted,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: active ? colors.accentInk : colors.textSecondary },
                    ]}
                  >
                    {p.label}
                  </Text>
                </ArcPressable>
              );
            })}
          </View>
        ) : null}

        {/* Inputs grid */}
        <View style={styles.fieldsGrid}>
          {spec.fields.map((f) => (
            <View key={f.key} style={styles.fieldCell}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{f.label}</Text>
              <TextInput
                value={textValues[f.key] ?? ''}
                onChangeText={(t) => {
                  setActivePreset(null);
                  setTextValues((prev) => ({ ...prev, [f.key]: t.replace(/[^\d.]/g, '') }));
                }}
                keyboardType="numeric"
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {spec.toggleLabel ? (
          <View style={styles.toggleRow}>
            <Text style={[styles.fieldLabel, { color: colors.text, flex: 1 }]}>
              {spec.toggleLabel}
            </Text>
            <Switch
              value={toggled}
              onValueChange={(val) => {
                void triggerSelectionHaptic();
                setToggled(val);
              }}
              trackColor={{ false: colors.surfaceMuted, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        ) : null}

        {/* Cap meters */}
        <View style={{ gap: spacing.md }}>
          {result.pools.map((p) => (
            <ArcUsageMeter
              key={p.label}
              label={p.label}
              valueLabel={`₹${Math.round(p.used).toLocaleString('en-IN')} / ₹${Math.round(p.cap).toLocaleString('en-IN')}`}
              ratio={p.cap > 0 ? p.used / p.cap : 0}
              note={p.note}
              tone={p.tone}
            />
          ))}
        </View>
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.xl,
  },
  inner: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamilies.displaySemi,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  sub: {
    fontFamily: fontFamilies.sans,
    fontSize: 11.5,
  },
  resultBox: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  resLabel: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
  resHero: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 30,
    letterSpacing: -0.8,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 2,
  },
  metaLbl: {
    fontFamily: fontFamilies.sans,
    fontSize: 11.5,
  },
  metaVal: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  verdict: {
    fontFamily: fontFamilies.sans,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  presetChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 12.5,
  },
  fieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  fieldCell: {
    width: '48%',
    flexGrow: 1,
    gap: 4,
  },
  fieldLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
  },
  input: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontFamily: fontFamilies.monoSemi,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 2,
  },
});
