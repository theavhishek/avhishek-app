import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, Clock, Search, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TOOL_CATALOG } from '@/screens/tools-screen';
import { useLiveContent } from '@/shared/sync/hooks';
import {
  movieOffersData,
  portfolioData,
  reviewsData,
  supportByIssuer,
} from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { EmptyState, Hairline, IconTapButton } from '@/shared/ui/primitives';

interface SearchHit {
  key: string;
  group: string;
  title: string;
  subtitle: string;
  route: string;
}

const ALIAS_MAP: Record<string, string[]> = {
  bms: ['bookmyshow'],
  bogo: ['buy 1 get 1'],
  amex: ['american express'],
  pnb: ['punjab national bank'],
  bob: ['bobcard', 'bank of baroda'],
  boi: ['bank of india'],
  ltf: ['lifetime free'],
  scbl: ['standard chartered'],
  mmt: ['makemytrip'],
  rupay: ['upi'],
};

export default function UnifiedSearchRoute() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data } = useLiveContent();

  const recentSearches = usePreferencesStore((s) => s.recentSearches);
  const addRecentSearch = usePreferencesStore((s) => s.addRecentSearch);
  const clearRecentSearches = usePreferencesStore((s) => s.clearRecentSearches);

  const [query, setQuery] = useState('');

  const expandedTerms = useMemo(() => {
    const raw = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return raw.map((t) => [t, ...(ALIAS_MAP[t] || [])]);
  }, [query]);

  const results = useMemo<SearchHit[]>(() => {
    if (expandedTerms.length === 0) return [];
    const matches = (hay: string) => {
      const h = hay.toLowerCase();
      return expandedTerms.every((alts) => alts.some((term) => h.includes(term)));
    };
    const hits: SearchHit[] = [];

    for (const grp of TOOL_CATALOG) {
      for (const tool of grp.items) {
        if (matches(`${tool.title} ${tool.subtitle}`)) {
          hits.push({
            key: `tool-${tool.id}`,
            group: 'Tools',
            title: tool.title,
            subtitle: tool.subtitle,
            route: tool.route,
          });
        }
      }
    }

    for (const r of reviewsData) {
      if (matches(`${r.title} ${r.shortTitle} ${r.summary} ${r.category} ${r.tags.join(' ')}`)) {
        hits.push({
          key: `rev-${r.slug}`,
          group: 'Reviews',
          title: r.shortTitle,
          subtitle: `${r.category} · ${r.readTime} min read`,
          route: `/cards/${r.slug}`,
        });
      }
    }

    for (const u of data.updates) {
      if (
        matches(
          `${u.title} ${u.summary} ${u.issuer ?? ''} ${(u.tags || []).join(' ')} ${(u.cards || []).join(' ')}`,
        )
      ) {
        hits.push({
          key: `upd-${u.slug}`,
          group: 'Updates',
          title: u.title,
          subtitle: [u.category, u.issuer].filter(Boolean).join(' · '),
          route: `/updates/${u.slug}`,
        });
      }
    }

    for (const c of portfolioData.cards) {
      if (
        matches(
          `${c.bank} ${c.card} ${c.network ?? ''} ${c.annualFee ?? ''} ${(c.bestFor || []).join(' ')}`,
        )
      ) {
        hits.push({
          key: `port-${c.id}`,
          group: 'Cards',
          title: `${c.bank} ${c.card}`,
          subtitle: [c.network, c.annualFee].filter(Boolean).join(' · ') || 'Portfolio card',
          route: '/cards',
        });
      }
    }

    for (const bank of Object.keys(supportByIssuer)) {
      if (matches(`${bank} helpline customer care nodal ombudsman whatsapp support`)) {
        hits.push({
          key: `sup-${bank}`,
          group: 'Bank support',
          title: `${bank} support`,
          subtitle: 'Helpline, Nodal Officer, Ombudsman & bill pay',
          route: '/tools/support',
        });
      }
    }

    for (const o of movieOffersData.offers) {
      const iss = movieOffersData.issuers[o.issuer]?.name ?? o.issuer;
      if (matches(`${iss} ${o.cards.join(' ')} ${o.benefit} ${o.platform} ${o.code ?? ''}`)) {
        hits.push({
          key: `mov-${o.id}`,
          group: 'Movie offers',
          title: `${iss} · ${o.cards.join(', ')}`,
          subtitle: o.benefit,
          route: '/offers?tab=movies',
        });
        if (hits.filter((h) => h.group === 'Movie offers').length >= 6) break;
      }
    }

    return hits.slice(0, 40);
  }, [expandedTerms, data.updates]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchHit[]>();
    for (const h of results) {
      const arr = map.get(h.group) || [];
      arr.push(h);
      map.set(h.group, arr);
    }
    return Array.from(map.entries());
  }, [results]);

  const openHit = (hit: SearchHit) => {
    addRecentSearch(query);
    router.push(hit.route as never);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.searchBarRow,
          {
            paddingTop: Math.max(insets.top, 8) + 4,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <IconTapButton accessibilityLabel="Back" onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </IconTapButton>
        <View style={[styles.inputWrap, { backgroundColor: colors.surfaceMuted }]}>
          <Search size={17} color={colors.textTertiary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            autoFocus
            placeholder="Search banks, cards, MCC, EMI, BMS…"
            placeholderTextColor={colors.textTertiary}
            style={[styles.input, { color: colors.text }]}
            returnKeyType="search"
            onSubmitEditing={() => addRecentSearch(query)}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear query">
              <X size={16} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
      >
        {query.trim().length === 0 ? (
          <View style={styles.section}>
            {recentSearches.length > 0 ? (
              <>
                <View style={styles.recentHead}>
                  <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
                    RECENT SEARCHES
                  </Text>
                  <Pressable onPress={clearRecentSearches} hitSlop={10}>
                    <Text style={[styles.clearText, { color: colors.accentText }]}>Clear</Text>
                  </Pressable>
                </View>
                {recentSearches.map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setQuery(item)}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.recentRow}
                  >
                    <Clock size={16} color={colors.textTertiary} />
                    <Text style={[styles.hitTitle, { color: colors.text }]}>{item}</Text>
                  </Pressable>
                ))}
              </>
            ) : (
              <View style={styles.hints}>
                <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
                  TRY SEARCHING
                </Text>
                <View style={styles.hintWrap}>
                  {[
                    'HSBC Live+',
                    'YES BANK refund',
                    'BMS BOGO',
                    'UPI ID',
                    'MCC 6540',
                    'No-Cost EMI',
                    'LTF RuPay',
                  ].map((h) => (
                    <Pressable
                      key={h}
                      onPress={() => setQuery(h)}
                      style={[
                        styles.hintChip,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.hintText, { color: colors.text }]}>{h}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>
        ) : grouped.length === 0 ? (
          <EmptyState
            title={`No results for “${query.trim()}”`}
            message="Try a bank name (HDFC, Axis, SBI), tool (UPI, EMI), or abbreviation (BMS, LTF, Amex)."
            actionLabel="Clear search"
            onAction={() => setQuery('')}
          />
        ) : (
          grouped.map(([group, items]) => (
            <View key={group} style={styles.groupBlock}>
              <Text
                style={[
                  styles.groupTitle,
                  { color: colors.textTertiary, paddingHorizontal: spacing.lg },
                ]}
              >
                {group.toUpperCase()} ({items.length})
              </Text>
              <View>
                {items.map((hit, idx) => (
                  <View key={hit.key}>
                    {idx > 0 ? <Hairline /> : null}
                    <Pressable
                      onPress={() => openHit(hit)}
                      android_ripple={{ color: colors.ripple }}
                      style={styles.hitRow}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.hitTitle, { color: colors.text }]} numberOfLines={2}>
                          {hit.title}
                        </Text>
                        <Text
                          style={[styles.hitSub, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          {hit.subtitle}
                        </Text>
                      </View>
                      <ChevronRight size={17} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.lg,
    paddingLeft: spacing.xs,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inputWrap: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: fontFamilies.sans,
    fontSize: 15,
    paddingVertical: 8,
  },
  section: { padding: spacing.lg, gap: spacing.sm },
  recentHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  groupTitle: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  clearText: { fontFamily: fontFamilies.sansSemi, fontSize: 13 },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
  },
  hints: { gap: spacing.md },
  hintWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hintChip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  hintText: { fontFamily: fontFamilies.sansMedium, fontSize: 13 },
  groupBlock: { marginTop: spacing.xl, gap: spacing.xs },
  hitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 58,
  },
  hitTitle: { fontFamily: fontFamilies.sansSemi, fontSize: 14.5, lineHeight: 20 },
  hitSub: { fontFamily: fontFamilies.sans, fontSize: 12.5 },
});
