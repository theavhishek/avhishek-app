import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { Bell, CheckCheck } from 'lucide-react-native';

import { formatDateDisplay } from '@/shared/formatting/dates';
import { useLiveContent } from '@/shared/sync/hooks';
import { usePreferencesStore, type NotificationPrefs } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { BankLogo } from '@/shared/ui/bank-logo';
import { ActionButton, Hairline, SectionHeader, StatusBadge } from '@/shared/ui/primitives';

const TOPICS: { key: keyof NotificationPrefs; label: string; desc: string }[] = [
  { key: 'breaking', label: 'Breaking banking updates', desc: 'Major policy & RBI notices' },
  {
    key: 'devaluations',
    label: 'Credit card devaluations',
    desc: 'Reward cuts, fee hikes & exclusions',
  },
  {
    key: 'myBankAlerts',
    label: 'Selected bank alerts',
    desc: 'Updates matching banks in My Cards',
  },
  {
    key: 'myCardAlerts',
    label: 'Selected card alerts',
    desc: 'Changes affecting your saved cards',
  },
  { key: 'launches', label: 'New card launches', desc: 'Fresh reviews & newly launched cards' },
  { key: 'dailyDeals', label: 'Daily deals', desc: 'CRED Deal of the Day & slice Spark' },
  { key: 'expiringOffers', label: 'Expiring offers', desc: 'Reminders before key offer deadlines' },
  { key: 'deadlines', label: 'Effective-date deadlines', desc: 'Upcoming rule changes in IST' },
];

export default function NotificationsRoute() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data } = useLiveContent();
  const [permStatus, setPermStatus] = useState<string | null>(null);

  const prefs = usePreferencesStore((s) => s.notificationPrefs);
  const updatePref = usePreferencesStore((s) => s.updateNotificationPref);
  const myCards = usePreferencesStore((s) => s.myCards);
  const readAlertIds = usePreferencesStore((s) => s.readAlertIds);
  const markAlertRead = usePreferencesStore((s) => s.markAlertRead);
  const markAllAlertsRead = usePreferencesStore((s) => s.markAllAlertsRead);

  const myBanks = useMemo(() => new Set(myCards.map((c) => c.bank.toLowerCase())), [myCards]);

  const alerts = useMemo(
    () =>
      data.updates
        .slice(0, 12)
        .map((u) => ({
          ...u,
          matchesMine: Boolean(u.issuer && myBanks.has(u.issuer.toLowerCase())),
          unread: !readAlertIds.includes(u.slug),
        }))
        .sort((a, b) => Number(b.matchesMine) - Number(a.matchesMine)),
    [data.updates, myBanks, readAlertIds],
  );

  const handleEnablePush = async () => {
    if (Platform.OS === 'web') {
      updatePref('enabled', true);
      setPermStatus(
        'Preferences saved locally. Push alerts activate on Android builds with Firebase FCM configured.',
      );
      return;
    }
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status === 'granted') {
        updatePref('enabled', true);
        setPermStatus(
          'Permission granted. Topic preferences saved locally (see FIREBASE-SETUP.md to connect remote FCM).',
        );
      } else {
        updatePref('enabled', false);
        setPermStatus(
          'Permission not granted — you can still browse all alerts inside this screen anytime.',
        );
      }
    } catch {
      setPermStatus('Could not request notification permission on this device.');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: spacing.xxxl + 16 }}
    >
      {/* Contextual permission prompt */}
      <View
        style={[styles.permCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={styles.permHead}>
          <Bell size={20} color={colors.accentText} />
          <Text style={[styles.permTitle, { color: colors.text }]}>
            {prefs.enabled ? 'Alert preferences active' : 'Optional alerts'}
          </Text>
        </View>
        <Text style={[styles.permDesc, { color: colors.textSecondary }]}>
          Stay ahead of card devaluations and offer deadlines without opening the app. Notifications
          are always optional.
        </Text>
        {!prefs.enabled ? (
          <ActionButton label="Enable notifications" onPress={handleEnablePush} />
        ) : null}
        {permStatus ? (
          <Text style={[styles.statusNote, { color: colors.textTertiary }]}>{permStatus}</Text>
        ) : null}
      </View>

      {/* Topic switches */}
      <View style={styles.section}>
        <SectionHeader title="Notification topics" meta="Stored locally; FCM-ready" />
        <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {TOPICS.map((t, idx) => (
            <View key={t.key}>
              {idx > 0 ? <Hairline /> : null}
              <View style={styles.switchRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>{t.label}</Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{t.desc}</Text>
                </View>
                <Switch
                  value={Boolean(prefs[t.key])}
                  onValueChange={(v) => updatePref(t.key, v)}
                  trackColor={{ false: colors.surfaceMuted, true: colors.accent }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Recent alerts feed */}
      <View style={styles.section}>
        <SectionHeader
          title="Recent alerts"
          actionLabel="Mark all read"
          onAction={() => markAllAlertsRead(alerts.map((a) => a.slug))}
        />
        <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {alerts.map((u, idx) => (
            <View key={u.slug}>
              {idx > 0 ? <Hairline /> : null}
              <Pressable
                onPress={() => {
                  markAlertRead(u.slug);
                  router.push(`/updates/${u.slug}` as never);
                }}
                android_ripple={{ color: colors.ripple }}
                style={styles.alertRow}
              >
                <BankLogo bankName={u.issuer || 'Bank'} logoUrl={u.tile?.logo} size={34} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.metaRow}>
                    {u.unread ? <StatusBadge label="New" tone="accent" /> : null}
                    {u.matchesMine ? <StatusBadge label="Your bank" tone="danger" /> : null}
                    <Text style={[styles.dateText, { color: colors.textTertiary }]}>
                      {formatDateDisplay(u.published)}
                    </Text>
                  </View>
                  <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={2}>
                    {u.title}
                  </Text>
                </View>
                {!u.unread ? <CheckCheck size={16} color={colors.textTertiary} /> : null}
              </Pressable>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  permCard: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  permHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  permTitle: { fontFamily: fontFamilies.displaySemi, fontSize: 18 },
  permDesc: { fontFamily: fontFamilies.sans, fontSize: 13.5, lineHeight: 20 },
  statusNote: { fontFamily: fontFamilies.sans, fontSize: 12, lineHeight: 17 },
  section: { marginTop: spacing.xl },
  box: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 62,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 64,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  dateText: { fontFamily: fontFamilies.mono, fontSize: 11 },
  rowTitle: { fontFamily: fontFamilies.sansSemi, fontSize: 14, lineHeight: 19 },
  rowSub: { fontFamily: fontFamilies.sans, fontSize: 12 },
});
