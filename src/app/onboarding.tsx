import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Search, ShieldCheck, X } from 'lucide-react-native';

import { portfolioData } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { BankLogo } from '@/shared/ui/bank-logo';
import { ActionButton, Hairline } from '@/shared/ui/primitives';

export default function OnboardingCardsModal() {
  const { colors } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const myCards = usePreferencesStore((s) => s.myCards);
  const toggleMyCard = usePreferencesStore((s) => s.toggleMyCard);
  const dismissOnboarding = usePreferencesStore((s) => s.dismissOnboarding);

  const catalogue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return portfolioData.cards
      .filter((c) => !q || c.bank.toLowerCase().includes(q) || c.card.toLowerCase().includes(q))
      .sort((a, b) => a.bank.localeCompare(b.bank) || a.card.localeCompare(b.card));
  }, [query]);

  const handleDone = () => {
    dismissOnboarding();
    router.back();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <Text style={[styles.title, { color: colors.text }]}>Pick the cards you hold</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Optional — skip anytime. We use only bank & card names on your device to highlight
          relevant devaluations, movie offers, and updates.
        </Text>
        <View style={[styles.safeNote, { backgroundColor: colors.successSoft }]}>
          <ShieldCheck size={16} color={colors.success} />
          <Text style={[styles.safeText, { color: colors.text }]}>
            Never asks for card numbers, CVVs, PINs, or OTPs.
          </Text>
        </View>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Search size={17} color={colors.textTertiary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search bank or card name…"
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <X size={16} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={catalogue}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={Hairline}
        renderItem={({ item }) => {
          const selected = myCards.some((m) => m.id === item.id);
          return (
            <Pressable
              onPress={() => toggleMyCard({ id: item.id, bank: item.bank, card: item.card })}
              android_ripple={{ color: colors.ripple }}
              style={styles.row}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
            >
              <BankLogo bankName={item.bank} size={34} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={[styles.cardName, { color: colors.text }]}>{item.card}</Text>
                <Text style={[styles.bankName, { color: colors.textSecondary }]}>
                  {item.bank}
                  {item.network ? ` · ${item.network}` : ''}
                </Text>
              </View>
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: selected ? colors.accent : 'transparent',
                    borderColor: selected ? colors.accent : colors.borderStrong,
                  },
                ]}
              >
                {selected ? <Check size={14} color={colors.accentInk} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        }}
      />

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.background, borderTopColor: colors.border },
        ]}
      >
        <ActionButton
          label={myCards.length > 0 ? `Done (${myCards.length} selected)` : 'Skip for now'}
          onPress={handleDone}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { padding: spacing.lg, gap: spacing.sm },
  title: { fontFamily: fontFamilies.display, fontSize: 22, letterSpacing: -0.4 },
  sub: { fontFamily: fontFamilies.sans, fontSize: 13, lineHeight: 19 },
  safeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm + 2,
  },
  safeText: { fontFamily: fontFamilies.sansMedium, fontSize: 12 },
  searchBox: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    marginTop: 4,
  },
  searchInput: { flex: 1, fontFamily: fontFamilies.sans, fontSize: 15, paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 60,
  },
  cardName: { fontFamily: fontFamilies.sansSemi, fontSize: 14.5 },
  bankName: { fontFamily: fontFamilies.sans, fontSize: 12.5 },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
