import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bookmark,
  Calculator,
  ChevronRight,
  Film,
  Landmark,
  Percent,
  PhoneCall,
  QrCode,
  ReceiptIndianRupee,
  WalletCards,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  emiIssuersData,
  movieOffersData,
  payData,
  recapsData,
  supportByIssuer,
  txChargesData,
} from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import {
  AmbientBackdrop,
  ArcPressable,
  ArcSectionReveal,
  GlassSurface,
  useArcToast,
} from '@/shared/ui/arc';
import { Hairline, IconTapButton, SectionHeader } from '@/shared/ui/primitives';

export const TOOL_CATALOG = [
  {
    group: 'Bill payment & banking',
    items: [
      {
        id: 'pay-bill',
        title: 'Pay credit card bill',
        subtitle: `NEFT, IMPS & UPI details for ${Object.keys(payData.methods).length} banks`,
        route: '/tools/pay-bill',
        Icon: Landmark,
      },
      {
        id: 'upi-id',
        title: 'Card bill UPI ID & QR',
        subtitle: 'Privacy-first local VPA & QR code generator',
        route: '/tools/upi-id',
        Icon: QrCode,
      },
      {
        id: 'support',
        title: 'Bank support & escalation',
        subtitle: `${Object.keys(supportByIssuer).length} issuers · Customer care to RBI Ombudsman`,
        route: '/tools/support',
        Icon: PhoneCall,
      },
    ],
  },
  {
    group: 'Calculators',
    items: [
      {
        id: 'loan-emi',
        title: 'Loan EMI calculator',
        subtitle: 'Reducing vs flat, true APR, prepayment savings & schedule',
        route: '/tools/loan-emi',
        Icon: Calculator,
      },
      {
        id: 'no-cost-emi',
        title: 'No-Cost EMI check',
        subtitle: `Real cost after 18% GST & fees · ${emiIssuersData.issuers.length} banks`,
        route: '/tools/no-cost-emi',
        Icon: Percent,
      },
      {
        id: 'tx-charges',
        title: 'Transaction charges',
        subtitle: `Wallet (MCC 6540) & utility (MCC 4900) fees · ${Object.keys(txChargesData.issuers).length} banks`,
        route: '/tools/tx-charges',
        Icon: WalletCards,
      },
      {
        id: 'movies',
        title: 'Movie offer calculator',
        subtitle: `Compare ${movieOffersData.offers.length} BookMyShow, District & PVR offers`,
        route: '/offers?tab=movies',
        Icon: Film,
      },
    ],
  },
  {
    group: 'Digests',
    items: [
      {
        id: 'recap',
        title: 'Monthly recap',
        subtitle: recapsData[0]?.title || 'All changes and launches of the month',
        route: `/recap/${recapsData[0]?.slug || 'november-2026'}`,
        Icon: ReceiptIndianRupee,
      },
    ],
  },
] as const;

export function ToolsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showToast } = useArcToast();
  const savedTools = usePreferencesStore((s) => s.savedTools);
  const toggleSavedTool = usePreferencesStore((s) => s.toggleSavedTool);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AmbientBackdrop height={340} />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 8 }]}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          Tools
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Built to run locally on device — fast at checkout, free with no sign-up.
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl + 96 }}>
        {TOOL_CATALOG.map((section, sIdx) => (
          <ArcSectionReveal key={section.group} index={sIdx} style={styles.section}>
            <SectionHeader title={section.group} />
            <GlassSurface borderRadius={radius.xl} style={styles.groupBox}>
              {section.items.map(({ id, title, subtitle, route, Icon }, idx) => {
                const pinned = savedTools.includes(id);
                return (
                  <View key={id}>
                    {idx > 0 ? <Hairline /> : null}
                    <ArcPressable
                      onPress={() => router.push(route as never)}
                      scaleTo={0.985}
                      style={styles.row}
                      accessibilityRole="button"
                      accessibilityLabel={`${title}. ${subtitle}`}
                    >
                      <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
                        <Icon size={20} color={colors.accentText} strokeWidth={2} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
                        <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                          {subtitle}
                        </Text>
                      </View>
                      <IconTapButton
                        accessibilityLabel={pinned ? `Unpin ${title}` : `Pin ${title} to Saved`}
                        onPress={() => {
                          toggleSavedTool(id);
                          showToast(pinned ? `Unpinned ${title}` : `Pinned ${title}`, 'info');
                        }}
                      >
                        <Bookmark
                          size={18}
                          color={pinned ? colors.accentText : colors.textTertiary}
                          fill={pinned ? colors.accentText : 'none'}
                        />
                      </IconTapButton>
                      <ChevronRight size={17} color={colors.textTertiary} />
                    </ArcPressable>
                  </View>
                );
              })}
            </GlassSurface>
          </ArcSectionReveal>
        ))}

        <Text style={[styles.privacyFoot, { color: colors.textTertiary }]}>
          Privacy guarantee: calculators run offline in local TypeScript. This app never asks for or
          stores full card numbers, CVVs, PINs, OTPs, or banking passwords.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: 4,
  },
  title: {
    fontFamily: fontFamilies.display,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontFamily: fontFamilies.sans,
    fontSize: 13.5,
    lineHeight: 19,
  },
  section: { marginTop: spacing.xl },
  groupBox: {
    marginHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    paddingVertical: spacing.md,
    minHeight: 72,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 15,
  },
  rowSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 12.5,
    lineHeight: 17,
  },
  privacyFoot: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xxl,
  },
});
