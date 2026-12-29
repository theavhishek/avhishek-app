import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  calculateNoCostEmi,
  noCostVerdict,
  type NoCostMode,
} from '@/features/calculators/core/emi';
import { formatINR, formatPct, parseAmountIN } from '@/shared/formatting/inr';
import { emiIssuersData } from '@/shared/sync/repository';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { Hairline, SegmentedTabs, StatusBadge } from '@/shared/ui/primitives';

export default function NoCostEmiRoute() {
  const { colors } = useTheme();
  const [priceText, setPriceText] = useState('50000');
  const [monthsText, setMonthsText] = useState('6');
  const [rateText, setRateText] = useState('16');
  const [feeText, setFeeText] = useState('299');
  const [bankFullDiscText, setBankFullDiscText] = useState('0');
  const [mode, setMode] = useState<NoCostMode>('upfront');
  const [selectedIssuerId, setSelectedIssuerId] = useState(emiIssuersData.issuers[0]?.id || '');

  const issuer = useMemo(
    () => emiIssuersData.issuers.find((i) => i.id === selectedIssuerId),
    [selectedIssuerId],
  );
  const price = parseAmountIN(priceText);
  const months = Math.floor(Number.parseFloat(monthsText) || 0);
  const annualRate = Number.parseFloat(rateText) || 0;
  const feeVal = Math.max(0, Number.parseFloat(feeText) || 0);
  const bankFullDisc = Math.max(0, Number.parseFloat(bankFullDiscText) || 0);

  const res = useMemo(
    () =>
      calculateNoCostEmi({
        price: Number.isFinite(price) ? price : 0,
        months,
        annualRate,
        mode,
        fee: feeVal > 0 ? { type: 'fixed', value: feeVal } : { type: 'none' },
        feeGst: true,
        gstOnInterest: true,
        gstRate: 18,
        interestGstRate: 18,
        bankDiscountFull: bankFullDisc,
        roundEmi: 'rupee',
      }),
    [price, months, annualRate, mode, feeVal, bankFullDisc],
  );
  const verdict = noCostVerdict(res);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      {res.ok ? (
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <StatusBadge
            label={
              verdict.kind === 'cheaper'
                ? 'EMI saves vs paying full'
                : verdict.kind === 'same'
                  ? 'Breaks even'
                  : 'Hidden extra cost'
            }
            tone={
              verdict.kind === 'cheaper'
                ? 'success'
                : verdict.kind === 'same'
                  ? 'neutral'
                  : 'danger'
            }
          />
          <Text
            style={[
              styles.verdictVal,
              { color: verdict.kind === 'cheaper' ? colors.success : colors.danger },
            ]}
          >
            {verdict.kind === 'cheaper'
              ? `−${formatINR(verdict.amount)}`
              : verdict.kind === 'same'
                ? '₹0 extra'
                : `+${formatINR(verdict.amount)}`}
          </Text>
          <Text style={[styles.verdictSub, { color: colors.textSecondary }]}>
            You pay {formatINR(res.effectiveCost)} on “No-Cost EMI” vs {formatINR(res.fullNet)}{' '}
            paying in full (effective APR: {formatPct(res.apr)}).
          </Text>
          <Hairline />
          <View style={styles.breakdown}>
            <View style={styles.bRow}>
              <Text style={[styles.bLabel, { color: colors.textSecondary }]}>
                Monthly EMI (card bill)
              </Text>
              <Text style={[styles.bVal, { color: colors.text }]}>{formatINR(res.emi)}</Text>
            </View>
            <View style={styles.bRow}>
              <Text style={[styles.bLabel, { color: colors.textSecondary }]}>
                Upfront interest discount
              </Text>
              <Text style={[styles.bVal, { color: colors.success }]}>
                −{formatINR(res.upfrontSubsidy, 2)}
              </Text>
            </View>
            <View style={styles.bRow}>
              <Text style={[styles.bLabel, { color: colors.textSecondary }]}>
                Interest charged by bank
              </Text>
              <Text style={[styles.bVal, { color: colors.text }]}>
                {formatINR(res.interest, 2)}
              </Text>
            </View>
            <View style={styles.bRow}>
              <Text style={[styles.bLabel, { color: colors.textSecondary }]}>
                18% GST on interest
              </Text>
              <Text style={[styles.bVal, { color: colors.danger }]}>
                +{formatINR(res.interestGst, 2)}
              </Text>
            </View>
            <View style={styles.bRow}>
              <Text style={[styles.bLabel, { color: colors.textSecondary }]}>
                Processing fee + 18% GST
              </Text>
              <Text style={[styles.bVal, { color: colors.danger }]}>
                +{formatINR(res.fee + res.feeGst, 2)}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.dangerSoft, borderColor: colors.border },
          ]}
        >
          {Object.values(res.errors).map((e) => (
            <Text key={e} style={{ color: colors.danger, fontFamily: fontFamilies.sansMedium }}>
              {e}
            </Text>
          ))}
        </View>
      )}

      <View
        style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <SegmentedTabs
          value={mode === 'regular' ? 'regular' : mode === 'cashback' ? 'cashback' : 'upfront'}
          onChange={(v) => setMode(v)}
          options={[
            { key: 'upfront', label: 'Upfront disc.' },
            { key: 'cashback', label: 'Cashback' },
            { key: 'regular', label: 'Standard EMI' },
          ]}
        />
        <View style={styles.row2}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Price (₹)</Text>
            <TextInput
              value={priceText}
              onChangeText={setPriceText}
              keyboardType="numeric"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Tenure (months)</Text>
            <TextInput
              value={monthsText}
              onChangeText={setMonthsText}
              keyboardType="number-pad"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
        </View>
        <View style={styles.row2}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Bank rate (% p.a.)</Text>
            <TextInput
              value={rateText}
              onChangeText={setRateText}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.lbl, { color: colors.textSecondary }]}>Processing fee (₹)</Text>
            <TextInput
              value={feeText}
              onChangeText={setFeeText}
              keyboardType="numeric"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <Text style={[styles.lbl, { color: colors.textSecondary }]}>
            Instant discount lost vs paying in full (₹)
          </Text>
          <TextInput
            value={bankFullDiscText}
            onChangeText={setBankFullDiscText}
            keyboardType="numeric"
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
              },
            ]}
          />
        </View>
      </View>

      {/* Bank EMI rule reference */}
      <Text style={[styles.secHead, { color: colors.text }]}>
        Bank EMI rules ({emiIssuersData.updated})
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.xs }}
      >
        {emiIssuersData.issuers.map((iss) => {
          const active = iss.id === selectedIssuerId;
          return (
            <Pressable
              key={iss.id}
              onPress={() => setSelectedIssuerId(iss.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.accent : colors.surface,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.accentInk : colors.textSecondary },
                ]}
              >
                {iss.short || iss.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {issuer?.programs.map((p, i) => (
        <View
          key={i}
          style={[styles.ruleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.ruleName, { color: colors.text }]}>
            {issuer.name} — {p.name}
          </Text>
          {p.fee?.note ? (
            <Text style={[styles.ruleBody, { color: colors.textSecondary }]}>{p.fee.note}</Text>
          ) : null}
          {p.rewards ? (
            <Text style={[styles.ruleBody, { color: colors.warning }]}>{p.rewards}</Text>
          ) : null}
          {p.rateNote ? (
            <Text style={[styles.ruleBody, { color: colors.textTertiary }]}>{p.rateNote}</Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl + 16 },
  summaryCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  verdictVal: {
    fontFamily: fontFamilies.display,
    fontSize: 32,
    letterSpacing: -0.7,
    fontVariant: ['tabular-nums'],
  },
  verdictSub: { fontFamily: fontFamilies.sans, fontSize: 13.5, lineHeight: 20 },
  breakdown: { gap: spacing.sm },
  bRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bLabel: { fontFamily: fontFamilies.sans, fontSize: 13 },
  bVal: { fontFamily: fontFamilies.monoSemi, fontSize: 13.5, fontVariant: ['tabular-nums'] },
  formCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  row2: { flexDirection: 'row', gap: spacing.md },
  lbl: { fontFamily: fontFamilies.sansMedium, fontSize: 12 },
  input: {
    minHeight: 46,
    borderRadius: radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    fontFamily: fontFamilies.monoSemi,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  secHead: { fontFamily: fontFamilies.displaySemi, fontSize: 18 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  chipText: { fontFamily: fontFamilies.sansSemi, fontSize: 12.5 },
  ruleCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  ruleName: { fontFamily: fontFamilies.sansSemi, fontSize: 14.5 },
  ruleBody: { fontFamily: fontFamilies.sans, fontSize: 12.5, lineHeight: 18 },
});
