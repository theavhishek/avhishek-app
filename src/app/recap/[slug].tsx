import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ExternalLink, Share2 } from 'lucide-react-native';

import { recapsData } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { READING_SCALE_MULTIPLIER, fontFamilies, spacing } from '@/shared/theme/tokens';
import { StructuredSectionView } from '@/shared/ui/article-content';
import { ActionButton, EmptyState, Hairline, IconTapButton } from '@/shared/ui/primitives';
import { openWebLink, shareCanonicalUrl } from '@/shared/utils/actions';

export default function RecapDetailRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const readingScale = usePreferencesStore((s) => s.readingScale);
  const recordReading = usePreferencesStore((s) => s.recordReading);

  const recap = recapsData.find((r) => r.slug === slug) || recapsData[0];

  useEffect(() => {
    if (recap) {
      recordReading({
        kind: 'recap',
        slug: recap.slug,
        title: recap.title,
        subtitle: 'Monthly digest',
        progress: 0.25,
      });
    }
  }, [recap, recordReading]);

  if (!recap) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState
          title="Recap unavailable"
          message="No monthly recap found yet."
          actionLabel="Go Home"
          onAction={() => router.replace('/')}
        />
      </View>
    );
  }

  const scale = READING_SCALE_MULTIPLIER[readingScale];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: 'Monthly Recap',
          headerRight: () => (
            <IconTapButton
              accessibilityLabel="Share recap"
              onPress={() => shareCanonicalUrl(recap.title, recap.canonicalUrl)}
            >
              <Share2 size={20} color={colors.text} />
            </IconTapButton>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          {recap.title}
        </Text>
        {recap.summary ? (
          <Text style={[styles.summary, { color: colors.textSecondary }]}>{recap.summary}</Text>
        ) : null}
        {recap.sections.map((sec, idx) => (
          <View key={sec.id} style={{ gap: spacing.md }}>
            {idx > 0 ? <Hairline /> : null}
            <Text style={[styles.secTitle, { color: colors.text }]}>{sec.heading}</Text>
            <StructuredSectionView section={sec} scale={scale} />
          </View>
        ))}
        <ActionButton
          label="Open full recap on avhishek.in"
          variant="outline"
          onPress={() => openWebLink(recap.canonicalUrl)}
          icon={<ExternalLink size={15} color={colors.text} />}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl + 24 },
  title: {
    fontFamily: fontFamilies.display,
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  summary: { fontFamily: fontFamilies.sansMedium, fontSize: 15, lineHeight: 22 },
  secTitle: { fontFamily: fontFamilies.displaySemi, fontSize: 20, marginTop: spacing.xs },
});
