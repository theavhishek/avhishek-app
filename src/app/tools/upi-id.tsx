import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, Copy, ExternalLink, ShieldCheck } from 'lucide-react-native';

import {
  buildSafeUpiId,
  buildUpiPaymentUri,
  extractUpiBankSpecs,
} from '@/features/calculators/core/upi';
import { payData } from '@/shared/sync/repository';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { BankLogo } from '@/shared/ui/bank-logo';
import { ActionButton, StatusBadge } from '@/shared/ui/primitives';
import { NativeQrCode } from '@/shared/ui/qr-code';
import { copyToClipboard, openActionUri, openWebLink } from '@/shared/utils/actions';

export default function UpiIdRoute() {
  const { colors } = useTheme();
  const specs = useMemo(() => extractUpiBankSpecs(payData.methods), []);
  const [selectedBank, setSelectedBank] = useState(specs[0]?.bank || 'ICICI Bank');
  const [mobile, setMobile] = useState('');
  const [lastDigits, setLastDigits] = useState('');
  const [amountText, setAmountText] = useState('');
  const [copied, setCopied] = useState(false);

  const spec = useMemo(
    () => specs.find((s) => s.bank === selectedBank) || specs[0],
    [specs, selectedBank],
  );

  const built = useMemo(() => {
    if (!spec || spec.requiresFullPan) return null;
    if (!mobile && !lastDigits) return null;
    return buildSafeUpiId(spec, { mobile, lastDigits });
  }, [spec, mobile, lastDigits]);

  const parsedAmount = Number.parseFloat(amountText.replace(/[^\d.]/g, ''));
  const upiUri =
    built?.ok && spec
      ? buildUpiPaymentUri(
          built.vpa,
          spec.bank,
          Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined,
        )
      : null;

  const handleCopy = async (text: string) => {
    if (await copyToClipboard(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  if (!spec) return null;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.privacyBox,
          { backgroundColor: colors.successSoft, borderColor: colors.border },
        ]}
      >
        <ShieldCheck size={18} color={colors.success} style={{ marginTop: 1 }} />
        <Text style={[styles.privacyText, { color: colors.text }]}>
          100% private & local: inputs stay in memory only and are never saved, logged, or sent
          anywhere. Full 15/16-digit card numbers are never requested.
        </Text>
      </View>

      <Text style={[styles.label, { color: colors.textSecondary }]}>Choose bank</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm }}
      >
        {specs.map((s) => {
          const active = s.bank === spec.bank;
          return (
            <Pressable
              key={s.bank}
              onPress={() => {
                setSelectedBank(s.bank);
                setLastDigits('');
                setCopied(false);
              }}
              style={[
                styles.bankChip,
                {
                  backgroundColor: active ? colors.accentSoft : colors.surface,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <BankLogo bankName={s.bank} size={26} />
              <Text
                style={[styles.bankChipText, { color: active ? colors.accentText : colors.text }]}
              >
                {s.bank.replace(' Small Finance Bank', '').replace(' Bank', '')}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {spec.requiresFullPan ? (
        <View
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <StatusBadge label="Format guide only · No PAN input" tone="warning" />
          <Text style={[styles.cardTitle, { color: colors.text }]}>{spec.bank} UPI format</Text>
          <Text
            style={[
              styles.templateBox,
              { color: colors.text, backgroundColor: colors.surfaceMuted },
            ]}
            selectable
          >
            {spec.templateText}
          </Text>
          <Text style={[styles.helper, { color: colors.textSecondary }]}>
            {spec.bank}’s published UPI ID requires a full card number. For your security, Avhishek
            does not collect full card numbers — assemble it directly inside your UPI app or pay via
            NEFT/IMPS.
          </Text>
          {spec.time ? (
            <Text style={[styles.meta, { color: colors.textTertiary }]}>
              Posting time: {spec.time}
            </Text>
          ) : null}
          {spec.source?.url ? (
            <ActionButton
              label={`Open ${spec.bank} official guide`}
              onPress={() => openWebLink(spec.source!.url)}
              variant="outline"
              icon={<ExternalLink size={15} color={colors.text} />}
            />
          ) : null}
        </View>
      ) : (
        <View
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.meta, { color: colors.textTertiary }]}>
            Published pattern:{' '}
            <Text style={{ fontFamily: fontFamilies.mono }}>{spec.templateText}</Text>
          </Text>
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Registered 10-digit mobile
            </Text>
            <TextInput
              value={mobile}
              onChangeText={(t) => setMobile(t.replace(/\D/g, '').slice(0, 10))}
              keyboardType="number-pad"
              placeholder="9876543210"
              placeholderTextColor={colors.textTertiary}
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
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Last {spec.cardTailLength} card digits
            </Text>
            <TextInput
              value={lastDigits}
              onChangeText={(t) =>
                setLastDigits(t.replace(/\D/g, '').slice(0, spec.cardTailLength || 4))
              }
              keyboardType="number-pad"
              placeholder={'0'.repeat(spec.cardTailLength || 4)}
              placeholderTextColor={colors.textTertiary}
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
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Amount in ₹ (optional, embeds in QR)
            </Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="e.g. 5000"
              placeholderTextColor={colors.textTertiary}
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

          {built && !built.ok ? (
            <Text style={[styles.errText, { color: colors.danger }]}>{built.error}</Text>
          ) : null}

          {built?.ok && upiUri ? (
            <View style={styles.resultBlock}>
              <Text style={[styles.label, { color: colors.textTertiary }]}>GENERATED UPI ID</Text>
              <Text style={[styles.vpaText, { color: colors.text }]} selectable>
                {built.vpa}
              </Text>
              <View style={styles.qrPlate}>
                <NativeQrCode value={upiUri} size={204} />
              </View>
              <Text style={[styles.helper, { color: colors.textSecondary, textAlign: 'center' }]}>
                Always verify the payee name shown inside your UPI app before paying.
              </Text>
              <ActionButton
                label={copied ? 'Copied UPI ID' : 'Copy UPI ID'}
                onPress={() => handleCopy(built.vpa)}
                icon={
                  copied ? (
                    <Check size={17} color={colors.accentInk} />
                  ) : (
                    <Copy size={17} color={colors.accentInk} />
                  )
                }
              />
              <ActionButton
                label="Open in UPI app"
                variant="outline"
                onPress={() =>
                  openActionUri(
                    upiUri,
                    'No UPI app handled this link. Copy the UPI ID and paste it in GPay, PhonePe, or BHIM.',
                  )
                }
              />
            </View>
          ) : null}

          {spec.time ? (
            <Text style={[styles.meta, { color: colors.textTertiary }]}>
              Posting time: {spec.time}
            </Text>
          ) : null}
          {spec.source?.url ? (
            <Pressable onPress={() => openWebLink(spec.source!.url)} style={styles.srcLink}>
              <Text style={[styles.srcText, { color: colors.accentText }]}>
                {spec.source.label}
              </Text>
              <ExternalLink size={13} color={colors.accentText} />
            </Pressable>
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl + 16 },
  privacyBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  privacyText: { flex: 1, fontFamily: fontFamilies.sansMedium, fontSize: 12.5, lineHeight: 18 },
  label: { fontFamily: fontFamilies.sansMedium, fontSize: 12.5 },
  bankChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  bankChipText: { fontFamily: fontFamilies.sansSemi, fontSize: 13 },
  card: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  cardTitle: { fontFamily: fontFamilies.displaySemi, fontSize: 19 },
  templateBox: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 14,
    padding: spacing.md,
    borderRadius: radius.sm + 2,
  },
  input: {
    minHeight: 48,
    borderRadius: radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    fontFamily: fontFamilies.monoSemi,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  errText: { fontFamily: fontFamilies.sansMedium, fontSize: 12.5 },
  resultBlock: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  vpaText: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 16,
    textAlign: 'center',
  },
  qrPlate: {
    padding: 8,
    borderRadius: radius.lg,
    backgroundColor: '#FFFFFF',
  },
  helper: { fontFamily: fontFamilies.sans, fontSize: 12.5, lineHeight: 18 },
  meta: { fontFamily: fontFamilies.sans, fontSize: 12, lineHeight: 17 },
  srcLink: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 36 },
  srcText: { fontFamily: fontFamilies.sansMedium, fontSize: 12.5, flexShrink: 1 },
});
