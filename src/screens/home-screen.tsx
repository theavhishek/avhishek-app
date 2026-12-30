import { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  Calculator,
  CalendarClock,
  ChevronRight,
  Film,
  Landmark,
  Percent,
  PhoneCall,
  QrCode,
  ReceiptIndianRupee,
  Search,
  Settings,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dealFigure, dropWindowMs, rankDropDeals } from '@/features/calculators/core/deals';
import {
  formatCountdown,
  formatDateDisplay,
  formatTimeAgo,
  todayIST,
} from '@/shared/formatting/dates';
import { useLiveContent } from '@/shared/sync/hooks';
import { dealsData, recapsData, reviewsData } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import {
  AmbientBackdrop,
  ArcAnnouncementBar,
  ArcPressable,
  ArcSectionReveal,
  ArcStatusDot,
  ArcTimelineItem,
  ArcWalletStack,
  GlassSurface,
  type WalletStackCard,
} from '@/shared/ui/arc';
import { BankLogo, CardThumb } from '@/shared/ui/bank-logo';
import {
  BrandWordmark,
  Hairline,
  IconTapButton,
  SectionHeader,
  StatusBadge,
} from '@/shared/ui/primitives';

const FEATURED_SLUGS = [
  'indusind-kiwi-credit-card',
  'hsbc-live-plus',
  'swiggy-hdfc-ornge-blck-credit-card',
  'bobcard-cashback-credit-card',
];

function DropCountdown({ endMs }: { endMs: number }) {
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

  if (endMs <= now) {
    return <Text style={[styles.timerMono, { color: colors.textTertiary }]}>Ended</Text>;
  }
  const c = formatCountdown(endMs - now);
  return (
    <Text style={[styles.timerMono, { color: colors.accentText }]}>
      {c.d > 0 ? `${c.d}d ${c.h}h` : `${c.h}:${c.m}:${c.s}`} left
    </Text>
  );
}

const QUICK_TOOLS = [
  { id: 'pay-bill', label: 'Pay bill', route: '/tools/pay-bill', Icon: Landmark },
  { id: 'upi-id', label: 'UPI & QR', route: '/tools/upi-id', Icon: QrCode },
  { id: 'loan-emi', label: 'Loan EMI', route: '/tools/loan-emi', Icon: Calculator },
  { id: 'no-cost-emi', label: 'No-Cost EMI', route: '/tools/no-cost-emi', Icon: Percent },
  { id: 'movies', label: 'Movie calc', route: '/offers?tab=movies', Icon: Film },
  { id: 'support', label: 'Support', route: '/tools/support', Icon: PhoneCall },
] as const;

export function HomeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data, isRefetching, refetch } = useLiveContent();
  const myCards = usePreferencesStore((s) => s.myCards);
  const readAlertIds = usePreferencesStore((s) => s.readAlertIds);
  const continueReading = usePreferencesStore((s) => s.continueReading);
  const onboardingDismissed = usePreferencesStore((s) => s.onboardingDismissed);

  const updates = data.updates;
  const syncMeta = data.meta;
  const today = todayIST();

  const myBanks = useMemo(() => new Set(myCards.map((c) => c.bank.toLowerCase())), [myCards]);

  // Upcoming effective changes (devaluations / rule changes) sorted soonest first
  const upcomingChanges = useMemo(() => {
    const out: {
      slug: string;
      title: string;
      issuer: string;
      date: string;
      label: string;
      category: string;
      logo?: string;
      matchesMine: boolean;
    }[] = [];
    for (const u of updates) {
      for (const eff of u.effective || []) {
        if (eff.date >= today) {
          const matchesMine = Boolean(u.issuer && myBanks.has(u.issuer.toLowerCase()));
          out.push({
            slug: u.slug,
            title: u.title,
            issuer: u.issuer || 'Bank update',
            date: eff.date,
            label: eff.label,
            category: u.category,
            logo: u.tile?.logo,
            matchesMine,
          });
        }
      }
    }
    return out
      .sort((a, b) => Number(b.matchesMine) - Number(a.matchesMine) || a.date.localeCompare(b.date))
      .slice(0, 4);
  }, [updates, today, myBanks]);

  // Breaking alert matching user's cards or newest devaluation
  const topAlert = useMemo(() => {
    const mine = updates.find(
      (u) => u.category === 'devaluation' && u.issuer && myBanks.has(u.issuer.toLowerCase()),
    );
    return mine || updates.find((u) => u.category === 'devaluation') || updates[0];
  }, [updates, myBanks]);

  const unreadCount = useMemo(() => {
    const topIds = updates.slice(0, 6).map((u) => u.slug);
    return topIds.filter((id) => !readAlertIds.includes(id)).length;
  }, [updates, readAlertIds]);

  const latestCred = useMemo(
    () =>
      [...dealsData.drops]
        .filter((d) => d.source === 'cred')
        .sort((a, b) => b.date.localeCompare(a.date))[0],
    [],
  );
  const latestSlice = useMemo(
    () =>
      [...dealsData.drops]
        .filter((d) => d.source === 'slice')
        .sort((a, b) => b.date.localeCompare(a.date))[0],
    [],
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const latestReviews = useMemo(() => reviewsData.slice(0, 4), []);
  const latestUpdates = useMemo(() => updates.slice(0, 6), [updates]);
  const latestRecap = recapsData[0];

  const walletCards = useMemo<WalletStackCard[]>(() => {
    const picked = FEATURED_SLUGS.map((slug) => reviewsData.find((r) => r.slug === slug)).filter(
      (r): r is NonNullable<typeof r> => Boolean(r),
    );
    const list = picked.length >= 3 ? picked : reviewsData.slice(0, 4);
    return list.map((r) => ({
      id: r.slug,
      bank: r.shortTitle.split(/\s+/)[0] || 'Card',
      name: r.shortTitle,
      subtitle: `${r.category} · Interactive calculator inside`,
      badge: 'CALC',
      imageUrl: r.imageUrl,
      onPress: () =>
        router.push(`/cards/${r.slug}${r.kind === 'account' ? '?kind=account' : ''}` as never),
    }));
  }, [router]);

  const credWindow = latestCred ? dropWindowMs(latestCred) : null;
  const credTopDeals = useMemo(
    () => (latestCred ? rankDropDeals(latestCred, nowMs).slice(0, 3) : []),
    [latestCred, nowMs],
  );
  const sliceBest = useMemo(
    () => (latestSlice ? rankDropDeals(latestSlice, nowMs)[0] : null),
    [latestSlice, nowMs],
  );

  const handleRefresh = async () => {
    setNowMs(Date.now());
    await refetch();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AmbientBackdrop height={400} />

      {/* Compact frosted top bar */}
      <View
        style={[
          styles.topBar,
          {
            paddingTop: Math.max(insets.top, 8) + 4,
            backgroundColor: colors.glass,
            borderBottomColor: colors.glassBorder,
          },
        ]}
      >
        <View style={styles.brandBlock}>
          <BrandWordmark size={22} />
          <View style={styles.syncRow}>
            <ArcStatusDot
              color={syncMeta.status === 'error' ? colors.warning : colors.success}
              size={5}
              pulse={syncMeta.status !== 'error'}
            />
            <Text style={[styles.syncHint, { color: colors.textTertiary }]}>
              {syncMeta.status === 'error'
                ? 'Offline · cached data'
                : `Synced ${formatTimeAgo(syncMeta.lastSyncedAt)}`}
            </Text>
          </View>
        </View>
        <View style={styles.topActions}>
          <IconTapButton
            accessibilityLabel="Search cards, updates, offers, and tools"
            onPress={() => router.push('/search')}
          >
            <Search size={21} color={colors.text} strokeWidth={2} />
          </IconTapButton>
          <IconTapButton
            accessibilityLabel={`Alerts and notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            onPress={() => router.push('/notifications')}
          >
            <View>
              <Bell size={21} color={colors.text} strokeWidth={2} />
              {unreadCount > 0 ? (
                <View style={[styles.dotBadge, { backgroundColor: colors.accent }]} />
              ) : null}
            </View>
          </IconTapButton>
          <IconTapButton
            accessibilityLabel="Settings and preferences"
            onPress={() => router.push('/settings')}
          >
            <Settings size={20} color={colors.text} strokeWidth={2} />
          </IconTapButton>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xxxl + 96 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* High-signal breaking alert (never oversized hero fluff) */}
        {topAlert ? (
          <ArcSectionReveal
            index={0}
            style={{ marginHorizontal: spacing.lg, marginTop: spacing.lg }}
          >
            <ArcAnnouncementBar
              tag={`${topAlert.category === 'devaluation' ? 'DEVALUATION' : 'KEY UPDATE'}${topAlert.issuer ? ` · ${topAlert.issuer.toUpperCase()}` : ''}`}
              date={
                topAlert.effective?.[0]?.date
                  ? formatDateDisplay(topAlert.effective[0].date)
                  : undefined
              }
              title={topAlert.title}
              tone={topAlert.category === 'devaluation' ? 'danger' : 'accent'}
              onPress={() => router.push(`/updates/${topAlert.slug}` as never)}
            />
          </ArcSectionReveal>
        ) : null}

        {/* Interactive layered card deck (@uiarc Wallet stack) */}
        {walletCards.length > 0 ? (
          <ArcSectionReveal index={1} style={[styles.sectionBlock, { marginTop: spacing.xl }]}>
            <SectionHeader
              title="Featured reviews"
              meta="Tap card to open native review & calculator"
              actionLabel="All cards"
              onAction={() => router.push('/cards')}
            />
            <View style={{ paddingHorizontal: spacing.lg }}>
              <ArcWalletStack cards={walletCards} />
            </View>
          </ArcSectionReveal>
        ) : null}

        {/* Quick tools grid — 1-tap Liquid Glass tiles for checkout & support */}
        <ArcSectionReveal index={2} style={styles.sectionBlock}>
          <View style={styles.toolGrid}>
            {QUICK_TOOLS.map(({ id, label, route, Icon }) => (
              <ArcPressable
                key={id}
                onPress={() => router.push(route as never)}
                scaleTo={0.95}
                haptic
                containerStyle={styles.toolWrap}
                accessibilityRole="button"
                accessibilityLabel={`Open ${label}`}
              >
                <GlassSurface borderRadius={radius.md} style={styles.toolCell}>
                  <View style={[styles.toolIconBubble, { backgroundColor: colors.accentSoft }]}>
                    <Icon size={17} color={colors.accentText} strokeWidth={2.1} />
                  </View>
                  <Text style={[styles.toolLabel, { color: colors.text }]} numberOfLines={1}>
                    {label}
                  </Text>
                </GlassSurface>
              </ArcPressable>
            ))}
          </View>
        </ArcSectionReveal>

        {/* Optional lightweight prompt to personalize My Cards (skippable) */}
        {myCards.length === 0 && !onboardingDismissed ? (
          <ArcSectionReveal
            index={3}
            style={{ marginHorizontal: spacing.lg, marginTop: spacing.lg }}
          >
            <ArcPressable
              onPress={() => router.push('/onboarding')}
              scaleTo={0.98}
              accessibilityRole="button"
            >
              <GlassSurface borderRadius={radius.lg} style={styles.personalizeBar}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.personalizeTitle, { color: colors.text }]}>
                    Tailor alerts to cards you hold
                  </Text>
                  <Text style={[styles.personalizeSub, { color: colors.textSecondary }]}>
                    Pick bank & card names only — never card numbers.
                  </Text>
                </View>
                <StatusBadge label="Choose" tone="accent" />
              </GlassSurface>
            </ArcPressable>
          </ArcSectionReveal>
        ) : null}

        {/* Today's Drops — frosted live deal module */}
        {latestCred || latestSlice ? (
          <ArcSectionReveal index={4} style={styles.sectionBlock}>
            <SectionHeader
              title="Today’s drops"
              meta={`CRED (${latestCred?.date ?? '—'}) · slice Spark`}
              actionLabel="See all"
              onAction={() => router.push('/offers?tab=deals' as never)}
            />
            <GlassSurface borderRadius={radius.xl} style={styles.listGlass}>
              {credTopDeals.map((deal, idx) => {
                const fig = dealFigure(deal, latestCred!);
                return (
                  <View key={`${deal.brand}-${idx}`}>
                    {idx > 0 ? <Hairline /> : null}
                    <Pressable
                      onPress={() => router.push('/offers?tab=deals' as never)}
                      android_ripple={{ color: colors.ripple }}
                      style={styles.dealRow}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.rowTitle, { color: colors.text }]}>{deal.brand}</Text>
                        <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                          CRED Deal of the Day
                          {deal.value ? ` · ₹${deal.value.toLocaleString('en-IN')} voucher` : ''}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.monoFigure, { color: colors.success }]}>
                          {fig.big} {fig.small}
                        </Text>
                        {idx === 0 && credWindow ? <DropCountdown endMs={credWindow.end} /> : null}
                      </View>
                    </Pressable>
                  </View>
                );
              })}
              {latestSlice && sliceBest ? (
                <>
                  <Hairline />
                  <Pressable
                    onPress={() => router.push('/offers?tab=deals' as never)}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.dealRow}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]}>
                        slice Spark · {sliceBest.brand}
                      </Text>
                      <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                        Weekly drop ({latestSlice.deals.length} active offers)
                      </Text>
                    </View>
                    <Text style={[styles.monoFigure, { color: colors.accentText }]}>
                      {dealFigure(sliceBest, latestSlice).big}{' '}
                      {dealFigure(sliceBest, latestSlice).small}
                    </Text>
                  </Pressable>
                </>
              ) : null}
            </GlassSurface>
          </ArcSectionReveal>
        ) : null}

        {/* Upcoming changes & deadlines (@uiarc Timeline) */}
        {upcomingChanges.length > 0 ? (
          <ArcSectionReveal index={5} style={styles.sectionBlock}>
            <SectionHeader
              title="Upcoming changes"
              meta="Effective dates in IST"
              actionLabel="Alerts"
              onAction={() => router.push('/notifications')}
            />
            <GlassSurface borderRadius={radius.xl} style={styles.timelineGlass}>
              {upcomingChanges.map((item, idx) => (
                <ArcTimelineItem
                  key={`${item.slug}-${item.date}-${idx}`}
                  dotColor={item.matchesMine ? colors.accent : colors.danger}
                  isLast={idx === upcomingChanges.length - 1}
                >
                  <Pressable
                    onPress={() => router.push(`/updates/${item.slug}` as never)}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.timelineContent}
                  >
                    <BankLogo bankName={item.issuer} logoUrl={item.logo} size={34} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.inlineMeta}>
                        <Text style={[styles.datePill, { color: colors.danger }]}>
                          {formatDateDisplay(item.date)}
                        </Text>
                        {item.matchesMine ? <StatusBadge label="Your bank" tone="accent" /> : null}
                      </View>
                      <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={2}>
                        {item.label}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: colors.textTertiary }]}
                        numberOfLines={1}
                      >
                        {item.issuer}
                      </Text>
                    </View>
                    <CalendarClock size={16} color={colors.textTertiary} />
                  </Pressable>
                </ArcTimelineItem>
              ))}
            </GlassSurface>
          </ArcSectionReveal>
        ) : null}

        {/* Continue reading (only appears when user has reading history) */}
        {continueReading.length > 0 ? (
          <View style={styles.sectionBlock}>
            <SectionHeader title="Continue reading" />
            <GlassSurface borderRadius={radius.xl} style={styles.listGlass}>
              {continueReading.slice(0, 2).map((item, idx) => (
                <View key={`${item.kind}-${item.slug}`}>
                  {idx > 0 ? <Hairline /> : null}
                  <Pressable
                    onPress={() =>
                      router.push(
                        (item.kind === 'review'
                          ? `/cards/${item.slug}`
                          : item.kind === 'recap'
                            ? `/recap/${item.slug}`
                            : `/updates/${item.slug}`) as never,
                      )
                    }
                    android_ripple={{ color: colors.ripple }}
                    style={styles.dealRow}
                  >
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {item.subtitle}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.textTertiary} />
                  </Pressable>
                </View>
              ))}
            </GlassSurface>
          </View>
        ) : null}

        {/* Latest updates editorial stream */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Latest updates"
            meta={`${updates.length} published notices & offers`}
            actionLabel="Search"
            onAction={() => router.push('/search')}
          />
          <View style={styles.editorialStream}>
            {latestUpdates.map((u, idx) => {
              const tone =
                u.category === 'devaluation'
                  ? 'danger'
                  : u.category === 'revaluation'
                    ? 'success'
                    : u.category === 'offer'
                      ? 'warning'
                      : 'info';
              return (
                <View key={u.slug}>
                  {idx > 0 ? <Hairline /> : null}
                  <Pressable
                    onPress={() => router.push(`/updates/${u.slug}` as never)}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.editorialRow}
                  >
                    <BankLogo bankName={u.issuer || 'Bank'} logoUrl={u.tile?.logo} size={38} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.inlineMeta}>
                        <StatusBadge
                          label={u.category.charAt(0).toUpperCase() + u.category.slice(1)}
                          tone={tone}
                        />
                        <Text style={[styles.rowMetaDate, { color: colors.textTertiary }]}>
                          {formatDateDisplay(u.published)}
                        </Text>
                      </View>
                      <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={2}>
                        {u.title}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: colors.textSecondary }]}
                        numberOfLines={2}
                      >
                        {u.summary}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>

        {/* Recent card reviews */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Fresh reviews"
            meta="Real spend testing, catch upfront"
            actionLabel="All cards"
            onAction={() => router.push('/cards')}
          />
          <View style={styles.editorialStream}>
            {latestReviews.map((r, idx) => (
              <View key={r.slug}>
                {idx > 0 ? <Hairline /> : null}
                <Pressable
                  onPress={() =>
                    router.push(
                      `/cards/${r.slug}${r.kind === 'account' ? '?kind=account' : ''}` as never,
                    )
                  }
                  android_ripple={{ color: colors.ripple }}
                  style={styles.reviewRow}
                >
                  <CardThumb artKey={r.slug} imageUrl={r.imageUrl} width={72} height={46} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={2}>
                      {r.shortTitle}
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textTertiary }]}>
                      {r.category} · {r.readTime} min read · {formatDateDisplay(r.updated)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textTertiary} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>

        {/* Monthly recap compact frosted card */}
        {latestRecap ? (
          <View style={[styles.sectionBlock, { paddingHorizontal: spacing.lg }]}>
            <ArcPressable
              onPress={() => router.push(`/recap/${latestRecap.slug}` as never)}
              scaleTo={0.98}
            >
              <GlassSurface borderRadius={radius.xl} style={styles.recapRow}>
                <View style={[styles.toolIconBubble, { backgroundColor: colors.accentSoft }]}>
                  <ReceiptIndianRupee size={19} color={colors.accentText} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                    {latestRecap.title}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]} numberOfLines={2}>
                    Every devaluation, launch, and offer of the month in one digest.
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textTertiary} />
              </GlassSurface>
            </ArcPressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandBlock: { gap: 2 },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  syncHint: {
    fontFamily: fontFamilies.mono,
    fontSize: 10.5,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dotBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionBlock: {
    marginTop: spacing.xxl,
  },
  toolGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  toolWrap: {
    width: '30%',
    flexGrow: 1,
  },
  toolCell: {
    minHeight: 74,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  toolIconBubble: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
  },
  personalizeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  personalizeTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 14,
  },
  personalizeSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
  },
  listGlass: {
    marginHorizontal: spacing.lg,
  },
  timelineGlass: {
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  timelineContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
  },
  editorialStream: {
    paddingHorizontal: spacing.lg,
  },
  dealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    minHeight: 62,
  },
  editorialRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md + 2,
    minHeight: 72,
  },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  inlineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  datePill: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 11.5,
  },
  rowMetaDate: {
    fontFamily: fontFamilies.mono,
    fontSize: 11,
  },
  rowTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 15,
    lineHeight: 20,
  },
  rowSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 13,
    lineHeight: 18,
  },
  monoFigure: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  timerMono: {
    fontFamily: fontFamilies.mono,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
});
