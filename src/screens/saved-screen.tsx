import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, RefreshCw, Settings, Trash2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TOOL_CATALOG } from './tools-screen';
import { formatDateDisplay, formatTimeAgo } from '@/shared/formatting/dates';
import { useLiveContent } from '@/shared/sync/hooks';
import { movieOffersData, reviewsData, supportByIssuer } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { AmbientBackdrop, GlassSurface, useArcToast } from '@/shared/ui/arc';
import { BankLogo, CardThumb } from '@/shared/ui/bank-logo';
import {
  ActionButton,
  EmptyState,
  Hairline,
  IconTapButton,
  SectionHeader,
} from '@/shared/ui/primitives';

export function SavedScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showToast } = useArcToast();
  const { data, isRefetching, refetch } = useLiveContent();

  const savedReviews = usePreferencesStore((s) => s.savedReviews);
  const savedUpdates = usePreferencesStore((s) => s.savedUpdates);
  const savedOffers = usePreferencesStore((s) => s.savedOffers);
  const savedTools = usePreferencesStore((s) => s.savedTools);
  const savedBanks = usePreferencesStore((s) => s.savedBanks);
  const toggleSavedReview = usePreferencesStore((s) => s.toggleSavedReview);
  const toggleSavedUpdate = usePreferencesStore((s) => s.toggleSavedUpdate);
  const toggleSavedOffer = usePreferencesStore((s) => s.toggleSavedOffer);
  const toggleSavedBank = usePreferencesStore((s) => s.toggleSavedBank);

  const reviewItems = reviewsData.filter((r) => savedReviews.includes(r.slug));
  const updateItems = data.updates.filter((u) => savedUpdates.includes(u.slug));
  const offerItems = movieOffersData.offers.filter((o) => savedOffers.includes(o.id));
  const allTools = TOOL_CATALOG.flatMap((g) => [...g.items]);
  const toolItems = allTools.filter((t) => savedTools.includes(t.id));
  const bankItems = savedBanks.filter((b) => supportByIssuer[b]);

  const totalCount =
    reviewItems.length +
    updateItems.length +
    offerItems.length +
    toolItems.length +
    bankItems.length;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AmbientBackdrop height={320} />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 8 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
            Saved
          </Text>
          <Text style={[styles.subtitle, { color: colors.textTertiary }]}>
            {data.meta.status === 'error'
              ? `Offline cache · Synced ${formatTimeAgo(data.meta.lastSyncedAt)}`
              : `Saved on device · Synced ${formatTimeAgo(data.meta.lastSyncedAt)}`}
          </Text>
        </View>
        <IconTapButton accessibilityLabel="Refresh synced content" onPress={() => refetch()}>
          <RefreshCw size={20} color={isRefetching ? colors.accentText : colors.text} />
        </IconTapButton>
        <IconTapButton accessibilityLabel="Open settings" onPress={() => router.push('/settings')}>
          <Settings size={20} color={colors.text} />
        </IconTapButton>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl + 96 }}>
        {totalCount === 0 ? (
          <EmptyState
            title="Nothing saved yet"
            message="Bookmark card reviews, banking updates, movie offers, bank contacts, or pin your favorite tools for quick offline access."
            actionLabel="Browse cards"
            onAction={() => router.push('/cards')}
          />
        ) : null}

        {toolItems.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Pinned tools" />
            <GlassSurface borderRadius={radius.xl} style={styles.box}>
              {toolItems.map(({ id, title, subtitle, route, Icon }, idx) => (
                <View key={id}>
                  {idx > 0 ? <Hairline /> : null}
                  <Pressable
                    onPress={() => router.push(route as never)}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.row}
                  >
                    <Icon size={18} color={colors.accentText} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
                      <Text
                        style={[styles.rowSub, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {subtitle}
                      </Text>
                    </View>
                    <ChevronRight size={17} color={colors.textTertiary} />
                  </Pressable>
                </View>
              ))}
            </GlassSurface>
          </View>
        ) : null}

        {reviewItems.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Saved reviews" />
            <GlassSurface borderRadius={radius.xl} style={styles.box}>
              {reviewItems.map((r, idx) => (
                <View key={r.slug}>
                  {idx > 0 ? <Hairline /> : null}
                  <Pressable
                    onPress={() =>
                      router.push(
                        `/cards/${r.slug}${r.kind === 'account' ? '?kind=account' : ''}` as never,
                      )
                    }
                    android_ripple={{ color: colors.ripple }}
                    style={styles.row}
                  >
                    <CardThumb artKey={r.slug} imageUrl={r.imageUrl} width={58} height={36} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                        {r.shortTitle}
                      </Text>
                      <Text style={[styles.rowSub, { color: colors.textTertiary }]}>
                        {r.category} · {formatDateDisplay(r.updated)}
                      </Text>
                    </View>
                    <IconTapButton
                      accessibilityLabel={`Remove ${r.shortTitle}`}
                      onPress={() => {
                        toggleSavedReview(r.slug);
                        showToast('Removed review from Saved', 'info');
                      }}
                    >
                      <Trash2 size={17} color={colors.textTertiary} />
                    </IconTapButton>
                  </Pressable>
                </View>
              ))}
            </GlassSurface>
          </View>
        ) : null}

        {updateItems.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Saved updates" />
            <GlassSurface borderRadius={radius.xl} style={styles.box}>
              {updateItems.map((u, idx) => (
                <View key={u.slug}>
                  {idx > 0 ? <Hairline /> : null}
                  <Pressable
                    onPress={() => router.push(`/updates/${u.slug}` as never)}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.row}
                  >
                    <BankLogo bankName={u.issuer || 'Bank'} logoUrl={u.tile?.logo} size={34} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={2}>
                        {u.title}
                      </Text>
                      <Text style={[styles.rowSub, { color: colors.textTertiary }]}>
                        {formatDateDisplay(u.published)}
                      </Text>
                    </View>
                    <IconTapButton
                      accessibilityLabel={`Remove ${u.title}`}
                      onPress={() => {
                        toggleSavedUpdate(u.slug);
                        showToast('Removed update from Saved', 'info');
                      }}
                    >
                      <Trash2 size={17} color={colors.textTertiary} />
                    </IconTapButton>
                  </Pressable>
                </View>
              ))}
            </GlassSurface>
          </View>
        ) : null}

        {offerItems.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Saved movie offers" />
            <GlassSurface borderRadius={radius.xl} style={styles.box}>
              {offerItems.map((o, idx) => {
                const iss = movieOffersData.issuers[o.issuer]?.name ?? o.issuer;
                return (
                  <View key={o.id}>
                    {idx > 0 ? <Hairline /> : null}
                    <View style={styles.row}>
                      <BankLogo bankName={iss} size={34} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                          {iss} · {o.cards.join(', ')}
                        </Text>
                        <Text
                          style={[styles.rowSub, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          {o.benefit}
                        </Text>
                      </View>
                      <IconTapButton
                        accessibilityLabel="Remove saved offer"
                        onPress={() => {
                          toggleSavedOffer(o.id);
                          showToast('Removed offer from Saved', 'info');
                        }}
                      >
                        <Trash2 size={17} color={colors.textTertiary} />
                      </IconTapButton>
                    </View>
                  </View>
                );
              })}
            </GlassSurface>
          </View>
        ) : null}

        {bankItems.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Saved banks" />
            <GlassSurface borderRadius={radius.xl} style={styles.box}>
              {bankItems.map((bank, idx) => (
                <View key={bank}>
                  {idx > 0 ? <Hairline /> : null}
                  <Pressable
                    onPress={() => router.push('/tools/support')}
                    android_ripple={{ color: colors.ripple }}
                    style={styles.row}
                  >
                    <BankLogo bankName={bank} size={34} />
                    <Text style={[styles.rowTitle, { flex: 1, color: colors.text }]}>{bank}</Text>
                    <IconTapButton
                      accessibilityLabel={`Remove ${bank}`}
                      onPress={() => {
                        toggleSavedBank(bank);
                        showToast(`Removed ${bank}`, 'info');
                      }}
                    >
                      <Trash2 size={17} color={colors.textTertiary} />
                    </IconTapButton>
                  </Pressable>
                </View>
              ))}
            </GlassSurface>
          </View>
        ) : null}

        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xxl, gap: spacing.sm }}>
          <ActionButton
            label="Manage My Cards"
            variant="glass"
            onPress={() => router.push('/onboarding')}
          />
          <ActionButton
            label="Alerts & Preferences"
            variant="secondary"
            onPress={() => router.push('/notifications')}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    paddingBottom: spacing.md,
  },
  title: {
    fontFamily: fontFamilies.display,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontFamily: fontFamilies.mono,
    fontSize: 11,
    marginTop: 2,
  },
  section: { marginTop: spacing.xl },
  box: {
    marginHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    paddingVertical: spacing.md,
    minHeight: 62,
  },
  rowTitle: { fontFamily: fontFamilies.sansSemi, fontSize: 14.5 },
  rowSub: { fontFamily: fontFamilies.sans, fontSize: 12.5 },
});
