import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  TX_REASONS,
  computeTxCharge,
  resolveTxRule,
  txSentence,
} from '@/features/calculators/core/tx-charges';
import { formatDateDisplay, todayIST } from '@/shared/formatting/dates';
import { formatINR, parseAmountIN } from '@/shared/formatting/inr';
import { txChargesData } from '@/shared/sync/repository';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { AmbientBackdrop, ArcUsageMeter, GlassSurface } from '@/shared/ui/arc';
import { BankLogo } from '@/shared/ui/bank-logo';
import { Hairline, SegmentedTabs, StatusBadge } from '@/shared/ui/primitives';

export default function TxChargesRoute() {
  const { colors } = useTheme();
  const [category, setCategory] = useState<'wallet' | 'utility'>('wallet');
  const [amountText, setAmountText] = useState('15000');
  const [priorText, setPriorText] = useState('0');
  const today = todayIST();

  const amount = Math.max(0, parseAmountIN(amountText) || 0);
  const prior = Math.max(0, parseAmountIN(priorText) || 0);
  const catMeta = txChargesData.categories[category];

  const rows = useMemo(() => {
    const rank = (kind: string) => {
      if (kind === 'fee' || kind === 'free' || kind === 'exempt') return 0;
      if (kind === 'upcoming') return 1;
      return 2;
    };
    return Object.entries(txChargesData.issuers)
      .map(([id, issuer]) => {
        const { rule, upcoming } = resolveTxRule(
          txChargesData.rules,
          issuer.name,
          null,
          category,
          today,
        );
        const calc = computeTxCharge(rule, { amount, prior, today });
        return { id, issuer, rule, upcoming, calc };
      })
      .sort((a, b) => {
        const ra = rank(a.calc.kind);
        const rb = rank(b.calc.kind);
        if (ra !== rb) return ra - rb;
        const fa = a.calc.total ?? 999999;
        const fb = b.calc.total ?? 999999;
        return fa - fb || a.issuer.name.localeCompare(b.issuer.name);
      });
  }, [category, amount, prior, today]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AmbientBackdrop height={320} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <GlassSurface borderRadius={radius.xl}>
          <View style={styles.panel}>
            <SegmentedTabs
              value={category}
              onChange={setCategory}
              options={[
                { key: 'wallet', label: 'Wallet load (6540)' },
                { key: 'utility', label: 'Utility bill (4900)' },
              ]}
            />
            <View style={styles.row2}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.lbl, { color: colors.textSecondary }]}>This payment (₹)</Text>
                <TextInput
                  value={amountText}
                  onChangeText={setAmountText}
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
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.lbl, { color: colors.textSecondary }]}>
                  Earlier in cycle (₹)
                </Text>
                <TextInput
                  value={priorText}
                  onChangeText={setPriorText}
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
            <Text style={[styles.hint, { color: colors.textTertiary }]}>
              {catMeta?.hint} · Checked {formatDateDisplay(txChargesData.asOf)}
            </Text>
          </View>
        </GlassSurface>

        <GlassSurface borderRadius={radius.xl}>
          {rows.map(({ id, issuer, rule, calc }, idx) => {
            const hasNum = calc.total !== null;
            const isFree = calc.kind === 'exempt' || calc.kind === 'free';
            const badgeLabel =
              calc.kind === 'exempt'
                ? 'No fee'
                : calc.kind === 'free'
                  ? 'Under limit'
                  : calc.kind === 'fee'
                    ? formatINR(calc.total!, 2)
                    : TX_REASONS[calc.kind] || calc.kind;
            const limit = calc.limit && calc.limit > 0 ? calc.limit : null;
            const cycleUsed = prior + amount;
            return (
              <View key={id}>
                {idx > 0 ? <Hairline /> : null}
                <View style={styles.row}>
                  <BankLogo bankName={issuer.name} size={36} />
                  <View style={{ flex: 1, gap: 5 }}>
                    <View style={styles.headLine}>
                      <Text style={[styles.bankTitle, { color: colors.text }]}>{issuer.name}</Text>
                      <StatusBadge
                        label={badgeLabel}
                        tone={isFree ? 'success' : hasNum ? 'danger' : 'neutral'}
                      />
                    </View>
                    <Text style={[styles.sentence, { color: colors.textSecondary }]}>
                      {txSentence(rule, catMeta)}
                    </Text>
                    {limit ? (
                      <ArcUsageMeter
                        label="Free threshold used"
                        valueLabel={`${formatINR(Math.min(cycleUsed, limit))} / ${formatINR(limit)}`}
                        ratio={cycleUsed / limit}
                        tone={cycleUsed > limit ? 'danger' : 'success'}
                      />
                    ) : null}
                    {calc.kind === 'fee' && calc.fee !== null && calc.gst !== null ? (
                      <Text style={[styles.breakText, { color: colors.textTertiary }]}>
                        Fee {formatINR(calc.fee, 2)} + GST {formatINR(calc.gst, 2)}
                        {calc.headroom !== undefined && calc.headroom === 0
                          ? ' · Over free threshold'
                          : ''}
                      </Text>
                    ) : calc.headroom !== undefined && calc.headroom > 0 ? (
                      <Text style={[styles.breakText, { color: colors.success }]}>
                        {formatINR(calc.headroom)} free headroom remaining
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })}
        </GlassSurface>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl + 24 },
  panel: {
    padding: spacing.lg,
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
  hint: { fontFamily: fontFamilies.sans, fontSize: 12, lineHeight: 17 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
  },
  headLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  bankTitle: { fontFamily: fontFamilies.sansSemi, fontSize: 14.5 },
  sentence: { fontFamily: fontFamilies.sans, fontSize: 12.5, lineHeight: 18 },
  breakText: { fontFamily: fontFamilies.mono, fontSize: 11.5, fontVariant: ['tabular-nums'] },
});
