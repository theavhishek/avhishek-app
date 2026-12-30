import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ChevronDown, ChevronUp, ExternalLink, Search, X } from 'lucide-react-native';

import { formatDateDisplay } from '@/shared/formatting/dates';
import { payData } from '@/shared/sync/repository';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { AmbientBackdrop, ArcCopyButton, GlassSurface, useArcToast } from '@/shared/ui/arc';
import { BankLogo } from '@/shared/ui/bank-logo';
import { EmptyState, Hairline, StatusBadge } from '@/shared/ui/primitives';
import { openWebLink } from '@/shared/utils/actions';

export default function PayBillRoute() {
  const { colors } = useTheme();
  const { showToast } = useArcToast();
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>('HDFC Bank');

  const banks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.keys(payData.methods)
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
              placeholder="Find your bank (HDFC, ICICI, Axis, SBI…)"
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
        <Text style={[styles.checkedMeta, { color: colors.textTertiary }]}>
          {Object.keys(payData.methods).length} banks · Verified{' '}
          {payData.checked ? formatDateDisplay(payData.checked) : 'from official bank pages'}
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
            message="Check spelling or clear search to view all 26 supported issuers."
            actionLabel="Show all banks"
            onAction={() => setQuery('')}
          />
        }
        renderItem={({ item: bank }) => {
          const entry = payData.methods[bank];
          const isOpen = expanded === bank;
          return (
            <GlassSurface borderRadius={radius.xl}>
              <Pressable
                onPress={() => setExpanded(isOpen ? null : bank)}
                android_ripple={{ color: colors.ripple }}
                style={styles.cardHead}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
              >
                <BankLogo bankName={bank} size={36} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.bankName, { color: colors.text }]}>{bank}</Text>
                  <Text style={[styles.bankSub, { color: colors.textSecondary }]}>
                    {Array.from(
                      new Set((entry?.methods || []).map((m) => m.kind.toUpperCase())),
                    ).join(' · ') || 'View payment options'}
                  </Text>
                </View>
                {isOpen ? (
                  <ChevronUp size={18} color={colors.textSecondary} />
                ) : (
                  <ChevronDown size={18} color={colors.textSecondary} />
                )}
              </Pressable>

              {isOpen ? (
                <View style={styles.cardBody}>
                  {(entry?.methods || []).map((m, mi) => (
                    <View key={`${bank}-${m.kind}-${mi}`} style={{ gap: spacing.sm }}>
                      {mi > 0 ? <Hairline /> : null}
                      <View style={styles.methodHead}>
                        <StatusBadge label={m.kind.toUpperCase()} tone="info" />
                        <Text style={[styles.methodTitle, { color: colors.text }]}>{m.title}</Text>
                      </View>
                      {m.how ? (
                        <Text style={[styles.howText, { color: colors.textSecondary }]}>
                          {m.how}
                        </Text>
                      ) : null}
                      {m.fields?.map((f, fi) => {
                        const displayVal =
                          f.value ||
                          f.example ||
                          (f.pattern || [])
                            .map((p) => (typeof p === 'string' ? p : `<${p.ph}>`))
                            .join('');
                        return (
                          <View
                            key={fi}
                            style={[styles.fieldBox, { backgroundColor: colors.surfaceMuted }]}
                          >
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={[styles.fieldLabel, { color: colors.textTertiary }]}>
                                {f.label}
                              </Text>
                              <Text selectable style={[styles.fieldVal, { color: colors.text }]}>
                                {displayVal}
                              </Text>
                            </View>
                            {f.value ? (
                              <ArcCopyButton
                                value={f.value}
                                compact
                                onCopied={() => showToast(`${f.label} copied`, 'success')}
                              />
                            ) : null}
                          </View>
                        );
                      })}
                      {m.time ? (
                        <Text style={[styles.timeText, { color: colors.textTertiary }]}>
                          Posting time: {m.time}
                        </Text>
                      ) : null}
                      {m.note ? (
                        <Text style={[styles.noteText, { color: colors.warning }]}>{m.note}</Text>
                      ) : null}
                      {m.src?.url ? (
                        <Pressable onPress={() => openWebLink(m.src!.url)} style={styles.srcLink}>
                          <Text style={[styles.srcText, { color: colors.accentText }]}>
                            {m.src.label}
                          </Text>
                          <ExternalLink size={13} color={colors.accentText} />
                        </Pressable>
                      ) : null}
                    </View>
                  ))}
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
  checkedMeta: { fontFamily: fontFamilies.mono, fontSize: 11 },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    minHeight: 64,
  },
  bankName: { fontFamily: fontFamilies.sansSemi, fontSize: 15.5 },
  bankSub: { fontFamily: fontFamilies.mono, fontSize: 11.5 },
  cardBody: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.lg },
  methodHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  methodTitle: { fontFamily: fontFamilies.sansSemi, fontSize: 14.5 },
  howText: { fontFamily: fontFamilies.sans, fontSize: 13, lineHeight: 19 },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.sm + 2,
    gap: spacing.sm,
  },
  fieldLabel: { fontFamily: fontFamilies.sansMedium, fontSize: 11 },
  fieldVal: { fontFamily: fontFamilies.monoSemi, fontSize: 13.5, fontVariant: ['tabular-nums'] },
  timeText: { fontFamily: fontFamilies.sans, fontSize: 12 },
  noteText: { fontFamily: fontFamilies.sansMedium, fontSize: 12, lineHeight: 17 },
  srcLink: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 36 },
  srcText: { fontFamily: fontFamilies.sansMedium, fontSize: 12.5, flexShrink: 1 },
});
