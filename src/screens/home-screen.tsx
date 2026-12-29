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
  AlertTriangle,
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
import { BankLogo, CardThumb } from '@/shared/ui/bank-logo';
import {
  BrandWordmark,
  Hairline,
  IconTapButton,
  SectionHeader,
  StatusBadge,
} from '@/shared/ui/primitives';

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
      {/* Compact branded top bar */}
      <View
        style={[
          styles.topBar,
          {
            paddingTop: Math.max(insets.top, 8) + 4,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.brandBlock}>
          <BrandWordmark size={22} />
          <Text style={[styles.syncHint, { color: colors.textTertiary }]}>
            {syncMeta.status === 'error'
              ? 'Offline · cached data'
              : `Synced ${formatTimeAgo(syncMeta.lastSyncedAt)}`}
          </Text>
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
        contentContainerStyle={{ paddingBottom: spacing.xxxl + 16 }}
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
          <Pressable
            onPress={() => router.push(`/updates/${topAlert.slug}` as never)}
            android_ripple={{ color: colors.ripple }}
            style={[
              styles.alertStrip,
              {
                backgroundColor: colors.dangerSoft,
                borderColor: colors.border,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Important alert: ${topAlert.title}`}
          >
            <AlertTriangle size={18} color={colors.danger} style={{ marginTop: 2 }} />
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.alertMetaRow}>
                <Text
                  style={[styles.alertTag, { color: colors.danger, flex: 1 }]}
                  numberOfLines={1}
                >
                  {topAlert.category === 'devaluation' ? 'DEVALUATION' : 'KEY UPDATE'}
                  {topAlert.issuer ? ` · ${topAlert.issuer.toUpperCase()}` : ''}
                </Text>
                {topAlert.effective?.[0]?.date ? (
                  <Text
                    style={[styles.alertDate, { color: colors.danger, flexShrink: 0 }]}
                    numberOfLines={1}
                  >
                    {formatDateDisplay(topAlert.effective[0].date)}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.alertTitle, { color: colors.text }]} numberOfLines={2}>
                {topAlert.title}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} style={{ alignSelf: 'center' }} />
          </Pressable>
        ) : null}

        {/* Quick tools grid — 1-tap reach for checkout & support */}
        <View style={styles.sectionBlock}>
          <View style={styles.toolGrid}>
            {QUICK_TOOLS.map(({ id, label, route, Icon }) => (
              <Pressable
                key={id}
                onPress={() => router.push(route as never)}
                android_ripple={{ color: colors.ripple }}
                style={[
                  styles.toolCell,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Open ${label}`}
              >
                <Icon size={18} color={colors.accentText} strokeWidth={2} />
                <Text style={[styles.toolLabel, { color: colors.text }]} numberOfLines={1}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Optional lightweight prompt to personalize My Cards (skippable) */}
        {myCards.length === 0 && !onboardingDismissed ? (
          <Pressable
            onPress={() => router.push('/onboarding')}
            android_ripple={{ color: colors.ripple }}
            style={[
              styles.personalizeBar,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            accessibilityRole="button"
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.personalizeTitle, { color: colors.text }]}>
                Tailor alerts to cards you hold
              </Text>
              <Text style={[styles.personalizeSub, { color: colors.textSecondary }]}>
                Pick bank & card names only — never card numbers.
              </Text>
            </View>
            <StatusBadge label="Choose" tone="accent" />
          </Pressable>
        ) : null}

        {/* Today's Drops — compact live deal module */}
        {latestCred || latestSlice ? (
          <View style={styles.sectionBlock}>
            <SectionHeader
              title="Today’s drops"
              meta={`CRED (${latestCred?.date ?? '—'}) · slice Spark`}
              actionLabel="See all"
              onAction={() => router.push('/offers?tab=deals' as never)}
            />
            <View
              style={[
                styles.listContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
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
            </View>
          </View>
        ) : null}

        {/* Upcoming changes & deadlines */}
        {upcomingChanges.length > 0 ? (
          <View style={styles.sectionBlock}>
            <SectionHeader
              title="Upcoming changes"
              meta="Effective dates in IST"
              actionLabel="Alerts"
              onAction={() => router.push('/notifications')}
            />
            <View
              style={[
                styles.listContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {upcomingChanges.map((item, idx) => (
                <View key={`${item.slug}-${item.date}-${idx}`}>
                  {idx > 0 ? <Hairline /> : null}
                  <Pressable
                    onPress={() => router.push(`/updates/${item.slug}` as never)}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.changeRow}
                  >
                    <BankLogo bankName={item.issuer} logoUrl={item.logo} size={36} />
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
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Continue reading (only appears when user has reading history) */}
        {continueReading.length > 0 ? (
          <View style={styles.sectionBlock}>
            <SectionHeader title="Continue reading" />
            <View
              style={[
                styles.listContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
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
            </View>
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

        {/* Monthly recap compact banner */}
        {latestRecap ? (
          <View style={[styles.sectionBlock, { paddingHorizontal: spacing.lg }]}>
            <Pressable
              onPress={() => router.push(`/recap/${latestRecap.slug}` as never)}
              android_ripple={{ color: colors.ripple }}
              style={[
                styles.recapRow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <ReceiptIndianRupee size={20} color={colors.accentText} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                  {latestRecap.title}
                </Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]} numberOfLines={2}>
                  Every devaluation, launch, and offer of the month in one digest.
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textTertiary} />
            </Pressable>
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
  brandBlock: { gap: 1 },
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
  alertStrip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  alertMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  alertTag: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  alertDate: {
    fontFamily: fontFamilies.monoMedium,
    fontSize: 11,
  },
  alertTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 14,
    lineHeight: 19,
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
  toolCell: {
    width: '31.5%',
    flexGrow: 1,
    minHeight: 62,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  toolLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
  },
  personalizeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  personalizeTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 14,
  },
  personalizeSub: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
  },
  listContainer: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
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
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 68,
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
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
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
