import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  calculateLoan,
  prepaymentPlan,
  type InterestMethod,
} from '@/features/calculators/core/emi';
import { formatCompactINR, formatINR, formatPct, parseAmountIN } from '@/shared/formatting/inr';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import {
  AmbientBackdrop,
  ArcAccordion,
  ArcAnimatedCounter,
  ArcSplitBar,
  GlassSurface,
} from '@/shared/ui/arc';
import { DonutBreakdown } from '@/shared/ui/donut-chart';
import { Hairline, SegmentedTabs } from '@/shared/ui/primitives';

export default function LoanEmiRoute() {
  const { colors } = useTheme();
  const [principalText, setPrincipalText] = useState('10L');
  const [rateText, setRateText] = useState('10.5');
  const [yearsText, setYearsText] = useState('5');
  const [feePctText, setFeePctText] = useState('1');
  const [extraMonthlyText, setExtraMonthlyText] = useState('0');
  const [method, setMethod] = useState<InterestMethod>('reducing');
  const [showSchedule, setShowSchedule] = useState(false);

  const principal = parseAmountIN(principalText);
  const annualRate = Number.parseFloat(rateText);
  const years = Number.parseFloat(yearsText);
  const feePct = Number.parseFloat(feePctText) || 0;
  const extraMonthly = parseAmountIN(extraMonthlyText) || 0;
  const totalMonths = Math.max(0, Math.round((Number.isFinite(years) ? years : 0) * 12));

  const res = useMemo(
    () =>
      calculateLoan({
        principal: Number.isFinite(principal) ? principal : 0,
        annualRate: Number.isFinite(annualRate) ? annualRate : 0,
        totalMonths,
        method,
        fee: feePct > 0 ? { type: 'percent', value: feePct } : { type: 'none' },
        feeGst: true,
        gstRate: 18,
      }),
    [principal, annualRate, totalMonths, method, feePct],
  );

  const prepay = useMemo(() => {
    if (!res.ok || extraMonthly <= 0 || method === 'flat') return null;
    return prepaymentPlan({
      principal: res.principal,
      annualRate,
      months: res.months,
      recurring: { amount: extraMonthly, fromMonth: 1 },
      strategy: 'tenure',
    });
  }, [res, extraMonthly, annualRate, method]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AmbientBackdrop height={340} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {/* Result hero — frosted Liquid Glass, answer first */}
        {res.ok ? (
          <GlassSurface borderRadius={radius.xl}>
            <View style={styles.summaryCard}>
              <Text style={[styles.kpiLabel, { color: colors.textTertiary }]}>MONTHLY EMI</Text>
              <ArcAnimatedCounter
                value={formatINR(res.emi, 2)}
                style={[styles.kpiValue, { color: colors.text }]}
              />
              <View style={styles.subKpiRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.metaLbl, { color: colors.textTertiary }]}>
                    True APR (incl. fee+GST)
                  </Text>
                  <Text style={[styles.metaMono, { color: colors.accentText }]}>
                    {formatPct(res.apr)}
                  </Text>
                </View>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={[styles.metaLbl, { color: colors.textTertiary }]}>
                    Total repayment
                  </Text>
                  <Text style={[styles.metaMono, { color: colors.text }]}>
                    {formatINR(res.totalRepayment, 0)}
                  </Text>
                </View>
              </View>
              <ArcSplitBar
                height={8}
                segments={[
                  { label: 'Principal', value: res.principal, color: colors.text },
                  { label: 'Interest', value: res.totalInterest, color: colors.accent },
                  { label: 'Fees', value: res.upfrontCharges, color: colors.warning },
                ]}
              />
              <Hairline />
              <DonutBreakdown
                centerLabel="Total"
                centerValue={formatCompactINR(res.totalRepayment)}
                slices={[
                  {
                    label: 'Principal',
                    value: res.principal,
                    displayValue: formatINR(res.principal),
                    color: colors.text,
                  },
                  {
                    label: 'Interest',
                    value: res.totalInterest,
                    displayValue: formatINR(res.totalInterest),
                    color: colors.accent,
                  },
                  {
                    label: 'Fee + 18% GST',
                    value: res.upfrontCharges,
                    displayValue: formatINR(res.upfrontCharges, 2),
                    color: colors.warning,
                  },
                ]}
              />
              {prepay && prepay.interestSaved > 0 ? (
                <View style={[styles.prepayBanner, { backgroundColor: colors.successSoft }]}>
                  <Text style={[styles.prepayText, { color: colors.success }]}>
                    Paying {formatINR(extraMonthly)} extra/month saves{' '}
                    {formatINR(prepay.interestSaved)} interest and finishes {prepay.monthsSaved}{' '}
                    months early.
                  </Text>
                </View>
              ) : null}
            </View>
          </GlassSurface>
        ) : (
          <View
            style={[
              styles.errCard,
              { backgroundColor: colors.dangerSoft, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.errTitle, { color: colors.danger }]}>Check your inputs</Text>
            {Object.values(res.errors).map((err) => (
              <Text
                key={err}
                style={{ fontFamily: fontFamilies.sans, fontSize: 13, color: colors.text }}
              >
                • {err}
              </Text>
            ))}
          </View>
        )}

        {/* Inputs */}
        <GlassSurface borderRadius={radius.xl}>
          <View style={styles.formCard}>
            <SegmentedTabs
              value={method}
              onChange={setMethod}
              options={[
                { key: 'reducing', label: 'Reducing balance' },
                { key: 'flat', label: 'Flat rate' },
              ]}
            />
            <View style={styles.field}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Loan amount (supports 10L, 1.5L, 1cr)
              </Text>
              <TextInput
                value={principalText}
                onChangeText={setPrincipalText}
                placeholder="10L"
                placeholderTextColor={colors.textTertiary}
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
            <View style={styles.row2}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Rate (% / yr)
                </Text>
                <TextInput
                  value={rateText}
                  onChangeText={setRateText}
                  keyboardType="decimal-pad"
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
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Tenure (years)
                </Text>
                <TextInput
                  value={yearsText}
                  onChangeText={setYearsText}
                  keyboardType="decimal-pad"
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
            </View>
            <View style={styles.row2}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Processing fee (%)
                </Text>
                <TextInput
                  value={feePctText}
                  onChangeText={setFeePctText}
                  keyboardType="decimal-pad"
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
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Extra / month (₹)
                </Text>
                <TextInput
                  value={extraMonthlyText}
                  onChangeText={setExtraMonthlyText}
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
            </View>
          </View>
        </GlassSurface>

        {/* Expandable amortization schedule (@uiarc Accordion) */}
        {res.ok ? (
          <GlassSurface borderRadius={radius.xl}>
            <ArcAccordion
              title={`Amortization schedule (${res.schedule.rows.length} months)`}
              open={showSchedule}
              onToggle={() => setShowSchedule((s) => !s)}
            >
              <View style={[styles.schedRow, { backgroundColor: colors.surfaceMuted }]}>
                <Text style={[styles.schedHeadCell, { width: 38, color: colors.textTertiary }]}>
                  Mo
                </Text>
                <Text style={[styles.schedHeadCell, { flex: 1, color: colors.textTertiary }]}>
                  Principal
                </Text>
                <Text style={[styles.schedHeadCell, { flex: 1, color: colors.textTertiary }]}>
                  Interest
                </Text>
                <Text
                  style={[
                    styles.schedHeadCell,
                    { flex: 1, textAlign: 'right', color: colors.textTertiary },
                  ]}
                >
                  Balance
                </Text>
              </View>
              {res.schedule.rows.slice(0, 60).map((r) => (
                <View
                  key={r.month}
                  style={[
                    styles.schedRow,
                    { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
                  ]}
                >
                  <Text style={[styles.schedMono, { width: 38, color: colors.textTertiary }]}>
                    {r.month}
                  </Text>
                  <Text style={[styles.schedMono, { flex: 1, color: colors.text }]}>
                    {formatINR(r.principal)}
                  </Text>
                  <Text style={[styles.schedMono, { flex: 1, color: colors.accentText }]}>
                    {formatINR(r.interest)}
                  </Text>
                  <Text
                    style={[
                      styles.schedMono,
                      { flex: 1, textAlign: 'right', color: colors.textSecondary },
                    ]}
                  >
                    {formatINR(r.closing)}
                  </Text>
                </View>
              ))}
              {res.schedule.rows.length > 60 ? (
                <Text style={[styles.moreHint, { color: colors.textTertiary }]}>
                  Showing first 60 months of {res.schedule.rows.length}. Closing balance at month{' '}
                  {res.schedule.rows.length}: {formatINR(res.finalBalance, 2)}.
                </Text>
              ) : null}
            </ArcAccordion>
          </GlassSurface>
        ) : null}

        <Text style={[styles.disclaimer, { color: colors.textTertiary }]}>
          Illustrative estimate using exact paise rounding matching avhishek.in — not financial
          advice. Always verify against your bank’s Key Fact Statement (KFS).
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl + 24 },
  summaryCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  errCard: {
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  kpiLabel: { fontFamily: fontFamilies.sansBold, fontSize: 11, letterSpacing: 0.5 },
  kpiValue: {
    fontFamily: fontFamilies.display,
    fontSize: 34,
    letterSpacing: -0.8,
  },
  subKpiRow: { flexDirection: 'row', gap: spacing.md },
  metaLbl: { fontFamily: fontFamilies.sans, fontSize: 12 },
  metaMono: { fontFamily: fontFamilies.monoSemi, fontSize: 15, fontVariant: ['tabular-nums'] },
  prepayBanner: { padding: spacing.md, borderRadius: radius.md },
  prepayText: { fontFamily: fontFamilies.sansSemi, fontSize: 13, lineHeight: 19 },
  errTitle: { fontFamily: fontFamilies.sansBold, fontSize: 15 },
  formCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  row2: { flexDirection: 'row', gap: spacing.md },
  field: { gap: 5 },
  inputLabel: { fontFamily: fontFamilies.sansMedium, fontSize: 12 },
  input: {
    minHeight: 46,
    borderRadius: radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    fontFamily: fontFamilies.monoSemi,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  schedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: 9,
  },
  schedHeadCell: { fontFamily: fontFamilies.sansSemi, fontSize: 11 },
  schedMono: { fontFamily: fontFamilies.mono, fontSize: 12, fontVariant: ['tabular-nums'] },
  moreHint: { fontFamily: fontFamilies.sans, fontSize: 12, paddingTop: spacing.sm },
  disclaimer: { fontFamily: fontFamilies.sans, fontSize: 11.5, lineHeight: 17 },
});
