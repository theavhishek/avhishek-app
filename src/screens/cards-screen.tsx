import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bookmark, Check, Plus, Search, Trash2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDateDisplay } from '@/shared/formatting/dates';
import {
  portfolioData,
  reviewsData,
  type PortfolioCard,
  type ReviewItem,
} from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { BankLogo, CardThumb } from '@/shared/ui/bank-logo';
import {
  ActionButton,
  EmptyState,
  Hairline,
  IconTapButton,
  SegmentedTabs,
  StatusBadge,
} from '@/shared/ui/primitives';

type CardsTab = 'reviews' | 'mine' | 'owner';
const REVIEW_FILTERS = [
  'All',
  'Cashback',
  'RuPay / UPI',
  'Free / LTF',
  'Travel / Forex',
  'Debit',
  'Bank Account',
] as const;
const OWNER_FILTERS = ['All', 'LTF', 'RuPay', 'Cashback', 'Travel', 'Favorites'] as const;

export function CardsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [tab, setTab] = useState<CardsTab>('reviews');
  const [query, setQuery] = useState('');
  const [reviewFilter, setReviewFilter] = useState<string>('All');
  const [ownerFilter, setOwnerFilter] = useState<string>('All');

  const myCards = usePreferencesStore((s) => s.myCards);
  const savedReviews = usePreferencesStore((s) => s.savedReviews);
  const toggleSavedReview = usePreferencesStore((s) => s.toggleSavedReview);
  const removeMyCard = usePreferencesStore((s) => s.removeMyCard);

  const filteredReviews = useMemo<ReviewItem[]>(() => {
    const q = query.trim().toLowerCase();
    return reviewsData.filter((r) => {
      if (reviewFilter !== 'All' && !r.tags.includes(reviewFilter)) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.shortTitle.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [query, reviewFilter]);

  const filteredOwner = useMemo<PortfolioCard[]>(() => {
    const q = query.trim().toLowerCase();
    return portfolioData.cards.filter((c) => {
      if (ownerFilter === 'LTF' && c.annualFee !== 'LTF') return false;
      if (
        ownerFilter === 'RuPay' &&
        !String(c.network || '')
          .toLowerCase()
          .includes('rupay')
      )
        return false;
      if (
        ownerFilter === 'Cashback' &&
        !String(c.rewardType || '')
          .toLowerCase()
          .includes('cashback')
      )
        return false;
      if (
        ownerFilter === 'Travel' &&
        !(c.bestFor || []).some((b) => /travel|lounge|flight|hotel/i.test(b))
      )
        return false;
      if (ownerFilter === 'Favorites' && !c.favorite) return false;
      if (!q) return true;
      return (
        c.bank.toLowerCase().includes(q) ||
        c.card.toLowerCase().includes(q) ||
        (c.bestFor || []).some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [query, ownerFilter]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 8 }]}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          Cards
        </Text>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Search size={18} color={colors.textTertiary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search banks, cards, or categories…"
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            accessibilityLabel="Search cards"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
              <X size={16} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          options={[
            { key: 'reviews', label: 'Reviews', count: reviewsData.length },
            { key: 'mine', label: 'My cards', count: myCards.length },
            { key: 'owner', label: 'Abhishek’s', count: portfolioData.cards.length },
          ]}
        />
      </View>

      {tab === 'reviews' ? (
        <FlatList
          data={filteredReviews}
          keyExtractor={(item) => item.slug}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: spacing.xxxl }}
          ListHeaderComponent={
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {REVIEW_FILTERS.map((f) => {
                const active = reviewFilter === f;
                return (
                  <Pressable
                    key={f}
                    onPress={() => setReviewFilter(f)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.accent : colors.surface,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.accentInk : colors.textSecondary },
                      ]}
                    >
                      {f}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          }
          ItemSeparatorComponent={Hairline}
          ListEmptyComponent={
            <EmptyState
              title="No matching reviews"
              message="Try clearing your search or choosing a different category."
              actionLabel="Reset filters"
              onAction={() => {
                setQuery('');
                setReviewFilter('All');
              }}
            />
          }
          renderItem={({ item }) => {
            const isSaved = savedReviews.includes(item.slug);
            return (
              <Pressable
                onPress={() =>
                  router.push(
                    `/cards/${item.slug}${item.kind === 'account' ? '?kind=account' : ''}` as never,
                  )
                }
                android_ripple={{ color: colors.ripple }}
                style={styles.reviewItem}
              >
                <CardThumb artKey={item.slug} imageUrl={item.imageUrl} width={84} height={54} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.metaLine}>
                    <StatusBadge
                      label={item.kind === 'account' ? 'Account' : item.category}
                      tone={item.kind === 'account' ? 'info' : 'neutral'}
                    />
                    <Text style={[styles.metaSmall, { color: colors.textTertiary }]}>
                      {item.readTime} min · {formatDateDisplay(item.updated)}
                    </Text>
                  </View>
                  <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={2}>
                    {item.shortTitle}
                  </Text>
                  <Text style={[styles.itemSub, { color: colors.textSecondary }]} numberOfLines={2}>
                    {item.summary}
                  </Text>
                </View>
                <IconTapButton
                  accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save review'}
                  onPress={() => toggleSavedReview(item.slug)}
                >
                  <Bookmark
                    size={19}
                    color={isSaved ? colors.accentText : colors.textTertiary}
                    fill={isSaved ? colors.accentText : 'none'}
                  />
                </IconTapButton>
              </Pressable>
            );
          }}
        />
      ) : null}

      {tab === 'mine' ? (
        <FlatList
          data={myCards}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xxxl, paddingHorizontal: spacing.lg }}
          ListHeaderComponent={
            <View style={{ paddingVertical: spacing.md, gap: spacing.md }}>
              <Text style={[styles.noteText, { color: colors.textSecondary }]}>
                Your wallet stays strictly on your device and separate from Abhishek’s own
                collection. Only bank and card names are stored — never card numbers, CVVs, or OTPs.
              </Text>
              <ActionButton
                label="Add cards from catalogue"
                onPress={() => router.push('/onboarding')}
                icon={<Plus size={18} color={colors.accentInk} />}
              />
            </View>
          }
          ItemSeparatorComponent={Hairline}
          ListEmptyComponent={
            <EmptyState
              title="No cards selected yet"
              message="Add the cards you hold to highlight relevant devaluations, movie offers, and bank updates on Home."
              actionLabel="Select cards"
              onAction={() => router.push('/onboarding')}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.ownerRow}>
              <BankLogo bankName={item.bank} size={38} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.card}</Text>
                <Text style={[styles.itemSub, { color: colors.textSecondary }]}>{item.bank}</Text>
              </View>
              <IconTapButton
                accessibilityLabel={`Remove ${item.bank} ${item.card}`}
                onPress={() => removeMyCard(item.id)}
              >
                <Trash2 size={18} color={colors.danger} />
              </IconTapButton>
            </View>
          )}
        />
      ) : null}

      {tab === 'owner' ? (
        <FlatList
          data={filteredOwner}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xxxl }}
          ListHeaderComponent={
            <View>
              <View style={styles.ownerMetaBar}>
                <Text style={[styles.ownerStats, { color: colors.textSecondary }]}>
                  {portfolioData.meta.cardCount} active · {portfolioData.meta.issuerCount} banks ·{' '}
                  {portfolioData.meta.ltfCount} LTF · {portfolioData.meta.rupayCount} RuPay
                </Text>
                <Text style={[styles.ownerUpdated, { color: colors.textTertiary }]}>
                  Owner’s collection ({portfolioData.meta.updated})
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                {OWNER_FILTERS.map((f) => {
                  const active = ownerFilter === f;
                  return (
                    <Pressable
                      key={f}
                      onPress={() => setOwnerFilter(f)}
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
                        {f}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          }
          ItemSeparatorComponent={Hairline}
          ListEmptyComponent={
            <EmptyState
              title="No matching cards"
              message="Try clearing your search or choosing All."
              actionLabel="Reset"
              onAction={() => {
                setQuery('');
                setOwnerFilter('All');
              }}
            />
          }
          renderItem={({ item }) => {
            const heldByUser = myCards.some((m) => m.bank === item.bank && m.card === item.card);
            return (
              <View style={styles.ownerListItem}>
                <BankLogo bankName={item.bank} size={36} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.metaLine}>
                    <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                      {item.card}
                    </Text>
                    {heldByUser ? <Check size={14} color={colors.success} /> : null}
                  </View>
                  <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                    {item.bank}
                    {item.network ? ` · ${item.network}` : ''}
                    {item.annualFee ? ` · ${item.annualFee}` : ''}
                  </Text>
                  {item.bestFor?.length ? (
                    <Text
                      style={[styles.metaSmall, { color: colors.textTertiary }]}
                      numberOfLines={1}
                    >
                      {item.bestFor.join(' · ')}
                    </Text>
                  ) : null}
                </View>
                {item.annualFee === 'LTF' ? <StatusBadge label="LTF" tone="success" /> : null}
              </View>
            );
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  title: {
    fontFamily: fontFamilies.display,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  searchBox: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamilies.sans,
    fontSize: 15,
    paddingVertical: 10,
  },
  chipsRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 13,
  },
  reviewItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  metaSmall: {
    fontFamily: fontFamilies.mono,
    fontSize: 11,
  },
  itemTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 15,
    lineHeight: 20,
  },
  itemSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    lineHeight: 18,
  },
  noteText: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    lineHeight: 19,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 62,
  },
  ownerMetaBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: 2,
  },
  ownerStats: {
    fontFamily: fontFamilies.monoMedium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  ownerUpdated: {
    fontFamily: fontFamilies.sans,
    fontSize: 11.5,
  },
  ownerListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 66,
  },
});
