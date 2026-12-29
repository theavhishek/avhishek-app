import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, RefreshCw, Trash2 } from 'lucide-react-native';

import { formatTimeAgo } from '@/shared/formatting/dates';
import { useLiveContent } from '@/shared/sync/hooks';
import { bundledManifest, clearSyncCache } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import {
  fontFamilies,
  radius,
  spacing,
  type ReadingScale,
  type ThemeMode,
} from '@/shared/theme/tokens';
import { ActionButton, Hairline, SectionHeader, SegmentedTabs } from '@/shared/ui/primitives';

export default function SettingsRoute() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data, isRefetching, refetch } = useLiveContent();
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);
  const readingScale = usePreferencesStore((s) => s.readingScale);
  const setReadingScale = usePreferencesStore((s) => s.setReadingScale);
  const myCards = usePreferencesStore((s) => s.myCards);
  const [cacheMsg, setCacheMsg] = useState<string | null>(null);

  const handleClearCache = () => {
    clearSyncCache();
    setCacheMsg('Offline cache cleared. Bundled snapshot stays available until next sync.');
    refetch();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: spacing.xxxl + 16 }}
    >
      <View style={styles.section}>
        <SectionHeader title="Appearance" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SegmentedTabs<ThemeMode>
            value={themeMode}
            onChange={setThemeMode}
            options={[
              { key: 'system', label: 'System' },
              { key: 'light', label: 'Light' },
              { key: 'dark', label: 'Dark' },
            ]}
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Reading text size" />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SegmentedTabs<ReadingScale>
            value={readingScale}
            onChange={setReadingScale}
            options={[
              { key: 'small', label: 'Compact' },
              { key: 'default', label: 'Default' },
              { key: 'large', label: 'Large' },
            ]}
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Content sync" />
        <View
          style={[
            styles.box,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <Text style={[styles.monoLine, { color: colors.text }]}>
            Status: {data.meta.status.toUpperCase()} · Last synced{' '}
            {formatTimeAgo(data.meta.lastSyncedAt)}
          </Text>
          <Text style={[styles.subText, { color: colors.textSecondary }]}>
            Bundled snapshot: {bundledManifest.counts.reviews} reviews ·{' '}
            {bundledManifest.counts.updates} updates · {bundledManifest.counts.movieOffers} movie
            offers · {bundledManifest.counts.supportIssuers} banks.
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <ActionButton
              label={isRefetching ? 'Syncing…' : 'Sync now'}
              onPress={() => refetch()}
              style={{ flex: 1 }}
              icon={<RefreshCw size={16} color={colors.accentInk} />}
            />
            <ActionButton
              label="Reset cache"
              variant="outline"
              onPress={() =>
                Alert.alert(
                  'Reset cached data?',
                  'Your bookmarks and My Cards will NOT be deleted.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Reset', onPress: handleClearCache },
                  ],
                )
              }
              icon={<Trash2 size={16} color={colors.text} />}
            />
          </View>
          {cacheMsg ? (
            <Text style={[styles.subText, { color: colors.success }]}>{cacheMsg}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Personalization & alerts" />
        <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable
            onPress={() => router.push('/onboarding')}
            android_ripple={{ color: colors.ripple }}
            style={styles.navRow}
          >
            <Text style={[styles.rowTitle, { flex: 1, color: colors.text }]}>
              My Cards ({myCards.length} selected)
            </Text>
            <ChevronRight size={18} color={colors.textTertiary} />
          </Pressable>
          <Hairline />
          <Pressable
            onPress={() => router.push('/notifications')}
            android_ripple={{ color: colors.ripple }}
            style={styles.navRow}
          >
            <Text style={[styles.rowTitle, { flex: 1, color: colors.text }]}>
              Notification preferences
            </Text>
            <ChevronRight size={18} color={colors.textTertiary} />
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="About & legal" />
        <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {[
            { slug: 'about', label: 'About Avhishek' },
            { slug: 'privacy', label: 'Privacy Policy' },
            { slug: 'disclaimer', label: 'Disclaimer & Affiliate Disclosure' },
          ].map((item, idx) => (
            <View key={item.slug}>
              {idx > 0 ? <Hairline /> : null}
              <Pressable
                onPress={() => router.push(`/legal/${item.slug}` as never)}
                android_ripple={{ color: colors.ripple }}
                style={styles.navRow}
              >
                <Text style={[styles.rowTitle, { flex: 1, color: colors.text }]}>{item.label}</Text>
                <ChevronRight size={18} color={colors.textTertiary} />
              </Pressable>
            </View>
          ))}
        </View>
      </View>

      <Text style={[styles.footerNote, { color: colors.textTertiary }]}>
        Avhishek v1.0.0 · Independent credit card companion for avhishek.in. Not affiliated with any
        bank. Nothing here is financial advice.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.xl },
  box: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    minHeight: 54,
  },
  rowTitle: { fontFamily: fontFamilies.sansSemi, fontSize: 15 },
  monoLine: { fontFamily: fontFamilies.monoSemi, fontSize: 12.5 },
  subText: { fontFamily: fontFamilies.sans, fontSize: 12.5, lineHeight: 18 },
  footerNote: {
    fontFamily: fontFamilies.sans,
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xxl,
  },
});
