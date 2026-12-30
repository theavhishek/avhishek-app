import { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bookmark, ExternalLink, Minus, Plus, Search, Sparkles, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DEAL_SOURCES,
  dealFigure,
  dropStatus,
  dropWindowMs,
  isBestDeal,
  rankDropDeals,
  type DealDrop,
} from '@/features/calculators/core/deals';
import {
  effectiveMovieStatus,
  evaluateMovieOffer,
  isMovieEndingSoon,
  movieHeadline,
  rankMovieEvaluations,
  type MovieEvaluation,
} from '@/features/calculators/core/movie-offers';
import {
  addDaysIso,
  formatCountdown,
  formatDateDisplay,
  todayIST,
} from '@/shared/formatting/dates';
import { formatINR } from '@/shared/formatting/inr';
import { useLiveContent } from '@/shared/sync/hooks';
import { dealsData, movieOffersData } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import {
  AmbientBackdrop,
  ArcAnimatedCounter,
  ArcCopyButton,
  ArcPressable,
  ArcStatusDot,
  GlassSurface,
  useArcToast,
} from '@/shared/ui/arc';
import { BankLogo } from '@/shared/ui/bank-logo';
import {
  EmptyState,
  Hairline,
  IconTapButton,
  SegmentedTabs,
  StatusBadge,
} from '@/shared/ui/primitives';
import { openWebLink } from '@/shared/utils/actions';

type OffersTab = 'movies' | 'deals' | 'bank';

function LiveDropHeader({ drop }: { drop: DealDrop }) {
  const { colors } = useTheme();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = setInterval(() => setNow(Date.now()), 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !timer) {
        setNow(Date.now());
        timer = setInterval(() => setNow(Date.now()), 1000);
      } else if (state !== 'active' && timer) {
        clearInterval(timer);
        timer = null;
      }
    });
    return () => {
      if (timer) clearInterval(timer);
      sub.remove();
    };
  }, []);

  const src = DEAL_SOURCES[drop.source] || {
    name: drop.source,
    program: 'Drop',
    cadence: '',
    app: '',
  };
  const status = dropStatus(drop, now);
  const win = dropWindowMs(drop);
  const remaining = status === 'live' ? formatCountdown(win.end - now) : null;

  return (
    <View
      style={[
        styles.dropHeader,
        {
          backgroundColor: colors.glassStrong,
          borderColor: colors.glassBorder,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <ArcStatusDot
        color={status === 'live' ? colors.success : colors.textTertiary}
        size={6}
        pulse={status === 'live'}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.dropTitle, { color: colors.text }]}>
          {src.name} {src.program}
        </Text>
        <Text style={[styles.dropSub, { color: colors.textSecondary }]}>
          {formatDateDisplay(drop.date)} · {drop.deals.length} deals
          {drop.note ? ` · ${drop.note}` : ''}
        </Text>
      </View>
      {remaining ? (
        <StatusBadge
          label={
            remaining.d > 0
              ? `${remaining.d}d ${remaining.h}h left`
              : `${remaining.h}:${remaining.m}:${remaining.s}`
          }
          tone="accent"
        />
      ) : (
        <StatusBadge label={status === 'upcoming' ? 'Upcoming' : 'Ended'} tone="neutral" />
      )}
    </View>
  );
}

export function OffersScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showToast } = useArcToast();
  const { data, isRefetching, refetch } = useLiveContent();

  const routeTab: OffersTab =
    params.tab === 'deals' ? 'deals' : params.tab === 'bank' ? 'bank' : 'movies';
  const [localTab, setLocalTab] = useState<{ route: OffersTab; value: OffersTab } | null>(null);
  const tab: OffersTab = localTab && localTab.route === routeTab ? localTab.value : routeTab;
  const setTab = (next: OffersTab) => setLocalTab({ route: routeTab, value: next });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const handleRefresh = async () => {
    setNowMs(Date.now());
    await refetch();
  };

  // Movie calculator state
  const today = todayIST();
  const [ticketPriceText, setTicketPriceText] = useState('250');
  const [tickets, setTickets] = useState(2);
  const [platform, setPlatform] = useState<'all' | 'bms' | 'district' | 'pvr'>('all');
  const [movieQuery, setMovieQuery] = useState('');
  const [showDate, setShowDate] = useState<string>(today);
  const [myCardsOnly, setMyCardsOnly] = useState(false);
  const [dealFilter, setDealFilter] = useState<'all' | 'cred' | 'slice'>('all');

  const myCards = usePreferencesStore((s) => s.myCards);
  const savedOffers = usePreferencesStore((s) => s.savedOffers);
  const toggleSavedOffer = usePreferencesStore((s) => s.toggleSavedOffer);

  const ticketPrice = Math.max(0, Number.parseFloat(ticketPriceText.replace(/[^\d.]/g, '')) || 0);
  const bookingTotal = ticketPrice * tickets;

  const myCardBankTokens = useMemo(
    () =>
      myCards.map((c) =>
        c.bank
          .toLowerCase()
          .replace(/bank|india|card/gi, '')
          .trim(),
      ),
    [myCards],
  );

  const movieResults = useMemo<MovieEvaluation[]>(() => {
    const q = movieQuery.trim().toLowerCase();
    const evals: MovieEvaluation[] = [];
    for (const o of movieOffersData.offers) {
      const iss = movieOffersData.issuers[o.issuer];
      if (q) {
        const hay =
          `${iss?.name ?? o.issuer} ${(iss?.aliases || []).join(' ')} ${o.cards.join(' ')} ${o.benefit} ${o.code ?? ''} ${o.platform}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      if (myCardsOnly && myCardBankTokens.length > 0) {
        const issText = `${iss?.name ?? ''} ${(iss?.aliases || []).join(' ')}`.toLowerCase();
        if (!myCardBankTokens.some((b) => b && issText.includes(b))) continue;
      }
      const res = evaluateMovieOffer(o, {
        price: ticketPrice,
        tickets,
        platform: platform === 'all' ? '' : platform,
        category: 'movies',
        date: showDate,
        today,
      });
      if (res) evals.push(res);
    }
    return rankMovieEvaluations(evals);
  }, [movieQuery, myCardsOnly, myCardBankTokens, ticketPrice, tickets, platform, showDate, today]);

  const bestOffer = useMemo(
    () => movieResults.find((r) => r.eligible && r.instant && (r.discount ?? 0) > 0) || null,
    [movieResults],
  );

  const bankUpdates = useMemo(
    () =>
      data.updates.filter(
        (u) =>
          u.category === 'offer' ||
          u.type === 'offer' ||
          (u.tags || []).some((t) => /offer|cashback/i.test(t)),
      ),
    [data.updates],
  );

  const filteredDrops = useMemo(
    () =>
      [...dealsData.drops]
        .filter((d) => dealFilter === 'all' || d.source === dealFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [dealFilter],
  );

  const quickDates = useMemo(
    () => [
      { label: 'Today', iso: today },
      { label: 'Tomorrow', iso: addDaysIso(today, 1) },
      {
        label: 'Fri',
        iso: (() => {
          for (let i = 0; i < 7; i++) {
            const d = addDaysIso(today, i);
            if (new Date(`${d}T00:00:00Z`).getUTCDay() === 5) return d;
          }
          return today;
        })(),
      },
      {
        label: 'Sat',
        iso: (() => {
          for (let i = 0; i < 7; i++) {
            const d = addDaysIso(today, i);
            if (new Date(`${d}T00:00:00Z`).getUTCDay() === 6) return d;
          }
          return today;
        })(),
      },
    ],
    [today],
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AmbientBackdrop height={340} />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 8 }]}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          Offers
        </Text>
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          options={[
            { key: 'movies', label: 'Movies', count: movieOffersData.offers.length },
            { key: 'deals', label: 'Deals' },
            { key: 'bank', label: 'Bank', count: bankUpdates.length },
          ]}
        />
      </View>

      {tab === 'movies' ? (
        <FlatList
          data={movieResults.slice(0, 80)}
          keyExtractor={(item) => item.offer.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: spacing.xxxl + 96 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              colors={[colors.accent]}
            />
          }
          ListHeaderComponent={
            <View style={{ paddingBottom: spacing.md, gap: spacing.md }}>
              {/* Booking calculator panel — frosted Liquid Glass */}
              <GlassSurface borderRadius={radius.xl} style={{ marginHorizontal: spacing.lg }}>
                <View style={styles.calcPanel}>
                  <View style={styles.calcRow}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        Ticket price (₹)
                      </Text>
                      <TextInput
                        value={ticketPriceText}
                        onChangeText={setTicketPriceText}
                        keyboardType="numeric"
                        style={[
                          styles.numInput,
                          {
                            color: colors.text,
                            backgroundColor: colors.surface,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                        accessibilityLabel="Ticket price in rupees"
                      />
                    </View>
                    <View style={{ gap: 4 }}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        Tickets
                      </Text>
                      <View
                        style={[
                          styles.stepper,
                          { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                        ]}
                      >
                        <Pressable
                          onPress={() => setTickets((t) => Math.max(1, t - 1))}
                          style={styles.stepBtn}
                          accessibilityLabel="Decrease tickets"
                        >
                          <Minus size={16} color={colors.text} />
                        </Pressable>
                        <Text style={[styles.stepVal, { color: colors.text }]}>{tickets}</Text>
                        <Pressable
                          onPress={() => setTickets((t) => Math.min(10, t + 1))}
                          style={styles.stepBtn}
                          accessibilityLabel="Increase tickets"
                        >
                          <Plus size={16} color={colors.text} />
                        </Pressable>
                      </View>
                    </View>
                  </View>

                  <View style={styles.totalRow}>
                    <Text style={[styles.totalSub, { color: colors.textSecondary }]}>
                      Booking subtotal
                    </Text>
                    <ArcAnimatedCounter
                      value={formatINR(bookingTotal)}
                      style={[styles.totalVal, { color: colors.text }]}
                    />
                  </View>

                  {/* Show date quick picker */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: spacing.xs }}
                  >
                    {quickDates.map((d) => {
                      const active = showDate === d.iso;
                      return (
                        <ArcPressable
                          key={d.label}
                          onPress={() => setShowDate(d.iso)}
                          scaleTo={0.95}
                          style={[
                            styles.miniChip,
                            {
                              backgroundColor: active ? colors.accentSoft : colors.surfaceMuted,
                              borderColor: active ? colors.accent : 'transparent',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.miniChipText,
                              { color: active ? colors.accentText : colors.textSecondary },
                            ]}
                          >
                            {d.label}
                          </Text>
                        </ArcPressable>
                      );
                    })}
                  </ScrollView>

                  {bestOffer ? (
                    <View
                      style={[
                        styles.bestBanner,
                        { backgroundColor: colors.successSoft, borderColor: colors.glassBorder },
                      ]}
                    >
                      <Sparkles size={16} color={colors.success} />
                      <View style={{ flex: 1, gap: 1 }}>
                        <ArcAnimatedCounter
                          value={`BEST MATCH · SAVE ${formatINR(bestOffer.discount ?? 0)} (PAY ${formatINR(bestOffer.payable)})`}
                          style={[styles.bestLabel, { color: colors.success }]}
                        />
                        <Text style={[styles.bestTitle, { color: colors.text }]} numberOfLines={1}>
                          {movieOffersData.issuers[bestOffer.offer.issuer]?.name ??
                            bestOffer.offer.issuer}{' '}
                          {bestOffer.offer.cards.join(' / ')}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              </GlassSurface>

              {/* Platform & My Cards filter chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
              >
                {(
                  [
                    { k: 'all', l: 'All apps' },
                    { k: 'bms', l: 'BookMyShow' },
                    { k: 'district', l: 'District' },
                    { k: 'pvr', l: 'PVR INOX' },
                  ] as const
                ).map((p) => {
                  const active = platform === p.k;
                  return (
                    <ArcPressable
                      key={p.k}
                      onPress={() => setPlatform(p.k)}
                      scaleTo={0.94}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accent : colors.glass,
                          borderColor: active ? colors.accent : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.accentInk : colors.textSecondary },
                        ]}
                      >
                        {p.l}
                      </Text>
                    </ArcPressable>
                  );
                })}
                {myCards.length > 0 ? (
                  <ArcPressable
                    onPress={() => setMyCardsOnly((v) => !v)}
                    scaleTo={0.94}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: myCardsOnly ? colors.accent : colors.glass,
                        borderColor: myCardsOnly ? colors.accent : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: myCardsOnly ? colors.accentInk : colors.textSecondary },
                      ]}
                    >
                      My banks only
                    </Text>
                  </ArcPressable>
                ) : null}
              </ScrollView>

              {/* Search box */}
              <View style={{ paddingHorizontal: spacing.lg }}>
                <GlassSurface borderRadius={radius.md}>
                  <View style={styles.searchBox}>
                    <Search size={17} color={colors.textTertiary} />
                    <TextInput
                      value={movieQuery}
                      onChangeText={setMovieQuery}
                      placeholder="Filter by bank, card, or promo code…"
                      placeholderTextColor={colors.textTertiary}
                      style={[styles.searchInput, { color: colors.text }]}
                    />
                    {movieQuery ? (
                      <Pressable onPress={() => setMovieQuery('')} hitSlop={8}>
                        <X size={16} color={colors.textTertiary} />
                      </Pressable>
                    ) : null}
                  </View>
                </GlassSurface>
                <Text style={[styles.countHint, { color: colors.textTertiary }]}>
                  {movieResults.length > 80
                    ? `Top 80 of ${movieResults.length} checked offers — filter to narrow`
                    : `${movieResults.length} checked offers`}{' '}
                  (verified {movieOffersData.updated})
                </Text>
              </View>
            </View>
          }
          ItemSeparatorComponent={Hairline}
          ListEmptyComponent={
            <EmptyState
              title="No matching movie offers"
              message="Try clearing your filter, disabling My banks only, or changing platform."
              actionLabel="Reset filters"
              onAction={() => {
                setMovieQuery('');
                setPlatform('all');
                setMyCardsOnly(false);
              }}
            />
          }
          renderItem={({ item }) => {
            const o = item.offer;
            const iss = movieOffersData.issuers[o.issuer]?.name ?? o.issuer;
            const platName = movieOffersData.platforms[o.platform]?.name ?? o.platform;
            const status = effectiveMovieStatus(o, today);
            const saved = savedOffers.includes(o.id);
            const soon = isMovieEndingSoon(o, today);
            return (
              <View style={[styles.offerRow, { opacity: item.eligible ? 1 : 0.65 }]}>
                <BankLogo
                  bankName={iss}
                  logoUrl={movieOffersData.issuers[o.issuer]?.logo}
                  size={38}
                />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.inlineMeta}>
                    <Text style={[styles.offerIssuer, { color: colors.text }]} numberOfLines={1}>
                      {iss} · {o.cards.join(', ')}
                    </Text>
                  </View>
                  <Text style={[styles.offerSub, { color: colors.textSecondary }]}>
                    {platName} · {movieHeadline(o) || o.benefit}
                    {o.network ? ` · ${o.network}` : ''}
                  </Text>
                  {item.eligible && item.discount != null ? (
                    <Text
                      style={[
                        styles.savingsLine,
                        { color: item.instant ? colors.success : colors.info },
                      ]}
                    >
                      {item.instant
                        ? `Save ${formatINR(item.discount)} → Pay ${formatINR(item.payable)} (${Math.round(item.pctSaved)}%)`
                        : `Est. ${formatINR(item.discount)} back later`}
                    </Text>
                  ) : item.reason ? (
                    <Text style={[styles.reasonLine, { color: colors.warning }]}>
                      Not eligible: {item.reason}
                    </Text>
                  ) : null}
                  {item.conditions.length > 0 ? (
                    <Text
                      style={[styles.condText, { color: colors.textTertiary }]}
                      numberOfLines={2}
                    >
                      {item.conditions.slice(0, 3).join(' · ')}
                    </Text>
                  ) : null}
                  <View style={styles.offerActions}>
                    {soon ? <StatusBadge label="Ending soon" tone="warning" /> : null}
                    {status === 'expired' ? <StatusBadge label="Expired" tone="danger" /> : null}
                    {o.code ? (
                      <ArcCopyButton
                        value={o.code}
                        label={o.code}
                        copiedLabel="Copied"
                        onCopied={() => showToast(`Copied ${o.code}`, 'success')}
                      />
                    ) : null}
                    {o.source?.url ? (
                      <Pressable
                        onPress={() => openWebLink(o.source!.url)}
                        style={styles.termsBtn}
                        accessibilityRole="link"
                      >
                        <Text style={[styles.termsText, { color: colors.accentText }]}>T&Cs</Text>
                        <ExternalLink size={12} color={colors.accentText} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                <IconTapButton
                  accessibilityLabel={saved ? 'Remove saved offer' : 'Save offer'}
                  onPress={() => {
                    toggleSavedOffer(o.id);
                    showToast(saved ? 'Removed offer' : 'Offer saved', saved ? 'info' : 'success');
                  }}
                >
                  <Bookmark
                    size={18}
                    color={saved ? colors.accentText : colors.textTertiary}
                    fill={saved ? colors.accentText : 'none'}
                  />
                </IconTapButton>
              </View>
            );
          }}
        />
      ) : null}

      {tab === 'deals' ? (
        <FlatList
          data={filteredDrops}
          keyExtractor={(d) => `${d.source}-${d.date}`}
          contentContainerStyle={{ paddingBottom: spacing.xxxl + 96 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              colors={[colors.accent]}
            />
          }
          ListHeaderComponent={
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: spacing.lg,
                paddingBottom: spacing.md,
                gap: spacing.sm,
              }}
            >
              {(
                [
                  { k: 'all', l: 'All drops' },
                  { k: 'cred', l: 'CRED Daily' },
                  { k: 'slice', l: 'slice Spark' },
                ] as const
              ).map((opt) => {
                const active = dealFilter === opt.k;
                return (
                  <ArcPressable
                    key={opt.k}
                    onPress={() => setDealFilter(opt.k)}
                    scaleTo={0.94}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.accent : colors.glass,
                        borderColor: active ? colors.accent : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.accentInk : colors.textSecondary },
                      ]}
                    >
                      {opt.l}
                    </Text>
                  </ArcPressable>
                );
              })}
            </ScrollView>
          }
          renderItem={({ item: drop }) => {
            const ranked = rankDropDeals(drop, nowMs);
            const srcApp = DEAL_SOURCES[drop.source]?.app;
            return (
              <View style={{ marginBottom: spacing.lg }}>
                <LiveDropHeader drop={drop} />
                {ranked.map((deal, idx) => {
                  const fig = dealFigure(deal, drop);
                  const best = isBestDeal(deal, drop);
                  return (
                    <View key={`${deal.brand}-${idx}`}>
                      {idx > 0 ? <Hairline /> : null}
                      <View style={styles.dealRow}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <View style={styles.inlineMeta}>
                            <Text style={[styles.offerIssuer, { color: colors.text }]}>
                              {deal.brand}
                            </Text>
                            {best ? <StatusBadge label="Best deal" tone="success" /> : null}
                            {deal.soldOut ? <StatusBadge label="Sold out" tone="danger" /> : null}
                          </View>
                          <Text style={[styles.condText, { color: colors.textSecondary }]}>
                            {[
                              deal.value ? `${formatINR(deal.value)} voucher` : null,
                              deal.min ? `Min ${formatINR(deal.min)}` : null,
                              deal.cap ? `Up to ${formatINR(deal.cap)}` : null,
                              deal.limit,
                              deal.note,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Check app for exact availability'}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={[styles.dealBig, { color: colors.accentText }]}>
                            {fig.big}
                          </Text>
                          <Text style={[styles.condText, { color: colors.textTertiary }]}>
                            {fig.small}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
                {srcApp ? (
                  <Pressable
                    onPress={() => openWebLink(srcApp)}
                    style={[styles.openAppRow, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.termsText, { color: colors.accentText }]}>
                      Open {DEAL_SOURCES[drop.source]?.name ?? drop.source}
                    </Text>
                    <ExternalLink size={14} color={colors.accentText} />
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      ) : null}

      {tab === 'bank' ? (
        <FlatList
          data={bankUpdates}
          keyExtractor={(item) => item.slug}
          ItemSeparatorComponent={Hairline}
          contentContainerStyle={{ paddingBottom: spacing.xxxl + 96 }}
          ListEmptyComponent={
            <EmptyState
              title="No bank offers right now"
              message="Pull down to check avhishek.in for newly published offers."
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/updates/${item.slug}` as never)}
              android_ripple={{ color: colors.ripple }}
              style={styles.offerRow}
            >
              <BankLogo bankName={item.issuer || 'Bank'} logoUrl={item.tile?.logo} size={38} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.inlineMeta}>
                  <StatusBadge label={item.category} tone="warning" />
                  <Text style={[styles.condText, { color: colors.textTertiary }]}>
                    {formatDateDisplay(item.published)}
                  </Text>
                </View>
                <Text style={[styles.offerIssuer, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={[styles.offerSub, { color: colors.textSecondary }]} numberOfLines={2}>
                  {item.summary}
                </Text>
              </View>
            </Pressable>
          )}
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
  calcPanel: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  calcRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-end',
  },
  inputLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
  },
  numInput: {
    minHeight: 46,
    borderRadius: radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    fontFamily: fontFamilies.monoSemi,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    borderRadius: radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 16,
    minWidth: 26,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalSub: { fontFamily: fontFamilies.sans, fontSize: 13 },
  totalVal: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  miniChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  miniChipText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 12,
  },
  bestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  bestLabel: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  bestTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 14,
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
  searchBox: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamilies.sans,
    fontSize: 14,
    paddingVertical: 8,
  },
  countHint: {
    fontFamily: fontFamilies.mono,
    fontSize: 11,
    marginTop: 6,
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  inlineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  offerIssuer: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 14.5,
    lineHeight: 19,
  },
  offerSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    lineHeight: 18,
  },
  savingsLine: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  reasonLine: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
  },
  condText: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
    lineHeight: 17,
  },
  offerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  termsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
    paddingHorizontal: 4,
  },
  termsText: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 12.5,
  },
  dropHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  dropTitle: {
    fontFamily: fontFamilies.displaySemi,
    fontSize: 16,
  },
  dropSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
  },
  dealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 60,
  },
  dealBig: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  openAppRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
