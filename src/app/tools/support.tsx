import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  Search,
  X,
} from 'lucide-react-native';

import { supportByIssuer } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import {
  AmbientBackdrop,
  ArcCopyButton,
  ArcTimelineItem,
  GlassSurface,
  useArcToast,
} from '@/shared/ui/arc';
import { BankLogo } from '@/shared/ui/bank-logo';
import {
  ActionButton,
  EmptyState,
  Hairline,
  IconTapButton,
  StatusBadge,
} from '@/shared/ui/primitives';
import { cleanMailtoUri, cleanTelUri } from '@/shared/utils/links';
import { openActionUri, openWebLink } from '@/shared/utils/actions';

export default function BankSupportRoute() {
  const { colors } = useTheme();
  const { showToast } = useArcToast();
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>('HDFC Bank');
  const savedBanks = usePreferencesStore((s) => s.savedBanks);
  const toggleSavedBank = usePreferencesStore((s) => s.toggleSavedBank);

  const banks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.keys(supportByIssuer)
      .filter((b) => !q || b.toLowerCase().includes(q))
      .sort((a, b) => a.localeCompare(b));
  }, [query]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AmbientBackdrop height={300} />
      <View style={styles.top}>
        <GlassSurface borderRadius={radius.md}>
          <View style={styles.searchBox}>
            <Search size={17} color={colors.textTertiary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search 26 bank helplines…"
              placeholderTextColor={colors.textTertiary}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <X size={16} color={colors.textTertiary} />
              </Pressable>
            ) : null}
          </View>
        </GlassSurface>
        <Text style={[styles.meta, { color: colors.textTertiary }]}>
          Escalation order: 1 Customer Care → 2 Nodal Officer → 3 Principal Nodal → 4 RBI Ombudsman
        </Text>
      </View>

      <FlatList
        data={banks}
        keyExtractor={(b) => b}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl + 24 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            title="Bank not found"
            message="Clear search to browse all 26 banks."
            actionLabel="Reset"
            onAction={() => setQuery('')}
          />
        }
        ListFooterComponent={
          <GlassSurface borderRadius={radius.xl} style={{ marginTop: spacing.lg }}>
            <View style={styles.ombudsmanCard}>
              <StatusBadge label="Level 4 · Final Escalation" tone="warning" />
              <Text style={[styles.bankName, { color: colors.text }]}>
                RBI Integrated Ombudsman
              </Text>
              <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                If your bank does not resolve a written complaint within 30 days (or rejects it),
                escalate free on the official RBI CMS portal. Keep ticket numbers and timestamps
                from Levels 1–3.
              </Text>
              <ActionButton
                label="Open RBI CMS portal"
                variant="glass"
                onPress={() => openWebLink('https://cms.rbi.org.in/')}
                icon={<ExternalLink size={15} color={colors.text} />}
              />
            </View>
          </GlassSurface>
        }
        renderItem={({ item: bank }) => {
          const c = supportByIssuer[bank]!;
          const isOpen = expanded === bank;
          const saved = savedBanks.includes(bank);
          const levels = [
            { label: 'Level 1 · Customer Care', emails: c.l1Email },
            { label: 'Level 2 · Grievance / Nodal', emails: c.l2Email },
            { label: 'Level 3 · Principal Nodal Officer', emails: c.l3Email },
          ].filter((lvl) => lvl.emails?.length);
          return (
            <GlassSurface borderRadius={radius.xl}>
              <Pressable
                onPress={() => setExpanded(isOpen ? null : bank)}
                android_ripple={{ color: colors.ripple }}
                style={styles.cardHead}
              >
                <BankLogo bankName={bank} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.bankName, { color: colors.text }]}>{bank}</Text>
                  <Text style={[styles.subText, { color: colors.textTertiary }]}>
                    {[c.care?.[0], c.whatsapp ? 'WhatsApp' : null].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <IconTapButton
                  accessibilityLabel={saved ? `Remove ${bank}` : `Save ${bank}`}
                  onPress={() => {
                    toggleSavedBank(bank);
                    showToast(saved ? `Removed ${bank}` : `Saved ${bank}`, 'info');
                  }}
                >
                  <Bookmark
                    size={18}
                    color={saved ? colors.accentText : colors.textTertiary}
                    fill={saved ? colors.accentText : 'none'}
                  />
                </IconTapButton>
                {isOpen ? (
                  <ChevronUp size={18} color={colors.textSecondary} />
                ) : (
                  <ChevronDown size={18} color={colors.textSecondary} />
                )}
              </Pressable>

              {isOpen ? (
                <View style={styles.cardBody}>
                  {c.care?.length ? (
                    <View style={styles.level}>
                      <Text style={[styles.levelTag, { color: colors.textTertiary }]}>
                        HELPLINES (24×7 / CARD SUPPORT)
                      </Text>
                      {c.care.map((num) => (
                        <View key={num} style={styles.contactRow}>
                          <Phone size={15} color={colors.accentText} />
                          <Text
                            selectable
                            style={[styles.contactVal, { flex: 1, color: colors.text }]}
                            onPress={() => openActionUri(cleanTelUri(num))}
                          >
                            {num}
                          </Text>
                          <ArcCopyButton
                            value={num}
                            compact
                            onCopied={() => showToast(`Copied ${num}`, 'success')}
                          />
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {c.whatsapp?.wa ? (
                    <>
                      <Hairline />
                      <Pressable
                        onPress={() => openWebLink(`https://wa.me/${c.whatsapp!.wa}`)}
                        style={styles.contactRow}
                      >
                        <MessageCircle size={16} color={colors.success} />
                        <Text style={[styles.contactVal, { flex: 1, color: colors.success }]}>
                          WhatsApp Banking ({c.whatsapp.number || c.whatsapp.wa})
                        </Text>
                        <ExternalLink size={14} color={colors.success} />
                      </Pressable>
                    </>
                  ) : null}

                  {levels.length > 0 ? (
                    <View style={{ marginTop: 4 }}>
                      {levels.map((lvl, lIdx) => (
                        <ArcTimelineItem
                          key={lvl.label}
                          dotColor={
                            lIdx === 0 ? colors.info : lIdx === 1 ? colors.warning : colors.danger
                          }
                          isLast={lIdx === levels.length - 1}
                        >
                          <View style={styles.level}>
                            <Text style={[styles.levelTag, { color: colors.textTertiary }]}>
                              {lvl.label.toUpperCase()}
                            </Text>
                            {lvl.emails!.map((email) => (
                              <View key={email} style={styles.contactRow}>
                                <Mail size={15} color={colors.info} />
                                <Text
                                  selectable
                                  style={[styles.emailVal, { flex: 1, color: colors.accentText }]}
                                  onPress={() =>
                                    openActionUri(
                                      cleanMailtoUri(email, `Credit card complaint - ${bank}`),
                                    )
                                  }
                                >
                                  {email}
                                </Text>
                                <ArcCopyButton
                                  value={email}
                                  compact
                                  onCopied={() => showToast('Email copied', 'success')}
                                />
                              </View>
                            ))}
                          </View>
                        </ArcTimelineItem>
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </GlassSurface>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { padding: spacing.lg, gap: spacing.sm },
  searchBox: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: { flex: 1, fontFamily: fontFamilies.sans, fontSize: 15, paddingVertical: 8 },
  meta: { fontFamily: fontFamilies.sans, fontSize: 12, lineHeight: 17 },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    paddingVertical: spacing.md,
    minHeight: 62,
  },
  bankName: { fontFamily: fontFamilies.sansSemi, fontSize: 15 },
  subText: { fontFamily: fontFamilies.mono, fontSize: 11.5 },
  cardBody: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  level: { gap: 4 },
  levelTag: { fontFamily: fontFamilies.sansBold, fontSize: 10.5, letterSpacing: 0.4 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
  },
  contactVal: { fontFamily: fontFamilies.monoSemi, fontSize: 14, fontVariant: ['tabular-nums'] },
  emailVal: { fontFamily: fontFamilies.monoMedium, fontSize: 12.5 },
  bodyText: { fontFamily: fontFamilies.sans, fontSize: 13, lineHeight: 19 },
  ombudsmanCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
