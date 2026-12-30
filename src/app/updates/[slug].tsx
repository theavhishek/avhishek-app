import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Bookmark, ChevronRight, ExternalLink, Share2, Type } from 'lucide-react-native';

import { formatDateDisplay } from '@/shared/formatting/dates';
import { useLiveContent } from '@/shared/sync/hooks';
import { fetchUpdateMarkdown, reviewsData } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import {
  READING_SCALE_MULTIPLIER,
  fontFamilies,
  radius,
  spacing,
  type ReadingScale,
} from '@/shared/theme/tokens';
import {
  AmbientBackdrop,
  ArcPressable,
  ArcSkeleton,
  ArcStatusDot,
  GlassSurface,
  useArcToast,
} from '@/shared/ui/arc';
import { BankLogo } from '@/shared/ui/bank-logo';
import { NativeMarkdownView } from '@/shared/ui/article-content';
import { EmptyState, IconTapButton, StatusBadge } from '@/shared/ui/primitives';
import { isInternalAppLink, shareCanonicalUrl, useSmartLink } from '@/shared/utils/actions';

const SCALES: ReadingScale[] = ['small', 'default', 'large'];

export default function UpdateDetailRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const smartLink = useSmartLink();
  const { showToast } = useArcToast();
  const { data } = useLiveContent();

  const readingScale = usePreferencesStore((s) => s.readingScale);
  const setReadingScale = usePreferencesStore((s) => s.setReadingScale);
  const savedUpdates = usePreferencesStore((s) => s.savedUpdates);
  const toggleSavedUpdate = usePreferencesStore((s) => s.toggleSavedUpdate);
  const recordReading = usePreferencesStore((s) => s.recordReading);
  const markAlertRead = usePreferencesStore((s) => s.markAlertRead);

  const item = useMemo(() => data.updates.find((u) => u.slug === slug), [data.updates, slug]);
  const [fetched, setFetched] = useState<{ slug: string; md: string | null } | null>(null);
  const [progress, setProgress] = useState(0);

  const markdown = item?.bodyMarkdown ?? (fetched?.slug === slug ? fetched.md : null);
  const loadingMd = Boolean(item && !item.bodyMarkdown && fetched?.slug !== slug);

  useEffect(() => {
    if (!item) return;
    markAlertRead(item.slug);
    recordReading({
      kind: 'update',
      slug: item.slug,
      title: item.title,
      subtitle: `${item.issuer || item.category} · ${formatDateDisplay(item.published)}`,
      progress: 0.2,
    });
    if (item.bodyMarkdown) return;
    let cancelled = false;
    fetchUpdateMarkdown(item.slug)
      .then((md) => {
        if (!cancelled) setFetched({ slug: item.slug, md: md ?? null });
      })
      .catch(() => {
        if (!cancelled) setFetched({ slug: item.slug, md: null });
      });
    return () => {
      cancelled = true;
    };
  }, [item, markAlertRead, recordReading]);

  const relatedReviews = useMemo(() => {
    if (!item?.reviews?.length) return [];
    return reviewsData.filter((r) => item.reviews!.includes(r.slug));
  }, [item]);

  if (!item) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState
          title="Update not found"
          message="This post may have been archived or removed from avhishek.in."
          actionLabel="Go Home"
          onAction={() => router.replace('/')}
        />
      </View>
    );
  }

  const isSaved = savedUpdates.includes(item.slug);
  const canonicalUrl = item.canonicalUrl || `https://avhishek.in/updates/${item.slug}`;
  const scale = READING_SCALE_MULTIPLIER[readingScale];

  const cycleScale = () => {
    const nextIdx = (SCALES.indexOf(readingScale) + 1) % SCALES.length;
    const nextScale = SCALES[nextIdx] ?? 'default';
    setReadingScale(nextScale);
    showToast(`Text size: ${nextScale}`, 'info');
  };

  const handleBookmark = () => {
    toggleSavedUpdate(item.slug);
    showToast(
      isSaved ? 'Removed from Saved' : 'Saved for offline reading',
      isSaved ? 'info' : 'success',
    );
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const max = Math.max(1, contentSize.height - layoutMeasurement.height);
    setProgress(Math.min(1, Math.max(0, contentOffset.y / max)));
  };

  const catTone =
    item.category === 'devaluation'
      ? 'danger'
      : item.category === 'revaluation'
        ? 'success'
        : item.category === 'offer'
          ? 'warning'
          : 'info';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AmbientBackdrop height={300} />
      <Stack.Screen
        options={{
          title: 'Update',
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconTapButton
                accessibilityLabel={`Reading font size: ${readingScale}. Tap to change.`}
                onPress={cycleScale}
              >
                <Type size={19} color={colors.text} />
              </IconTapButton>
              <IconTapButton
                accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save update'}
                onPress={handleBookmark}
              >
                <Bookmark
                  size={20}
                  color={isSaved ? colors.accentText : colors.text}
                  fill={isSaved ? colors.accentText : 'none'}
                />
              </IconTapButton>
              <IconTapButton
                accessibilityLabel="Share canonical link"
                onPress={() => shareCanonicalUrl(item.title, canonicalUrl)}
              >
                <Share2 size={20} color={colors.text} />
              </IconTapButton>
            </View>
          ),
        }}
      />

      {/* Reading progress hairline */}
      <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: colors.accent, width: `${Math.round(progress * 100)}%` },
          ]}
        />
      </View>

      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingBottom: spacing.xxxl + 32 }}
      >
        <View style={styles.content}>
          <View style={styles.metaRow}>
            {item.issuer ? (
              <BankLogo bankName={item.issuer} logoUrl={item.tile?.logo} size={32} />
            ) : null}
            <StatusBadge
              label={item.category.charAt(0).toUpperCase() + item.category.slice(1)}
              tone={catTone}
            />
            {item.confirmation === 'official' ? (
              <StatusBadge label="Official notice" tone="neutral" />
            ) : null}
          </View>

          <Text style={[styles.headline, { color: colors.text }]} accessibilityRole="header">
            {item.title}
          </Text>

          <View style={styles.datesLine}>
            <Text style={[styles.dateText, { color: colors.textTertiary }]}>
              Published {formatDateDisplay(item.published)}
            </Text>
            {item.updated && item.updated !== item.published ? (
              <Text style={[styles.dateText, { color: colors.textTertiary }]}>
                · Updated {formatDateDisplay(item.updated)}
              </Text>
            ) : null}
          </View>

          {/* Effective dates frosted callout (clearly distinguished from publish date) */}
          {item.effective?.length ? (
            <GlassSurface borderRadius={radius.lg} style={styles.effectiveGlass}>
              <View style={styles.effectiveBox}>
                <ArcStatusDot color={colors.danger} size={7} pulse />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.effTag, { color: colors.danger }]}>
                    EFFECTIVE DATES (IST)
                  </Text>
                  {item.effective.map((eff, i) => (
                    <Text key={i} style={[styles.effLine, { color: colors.text }]}>
                      <Text style={{ fontFamily: fontFamilies.monoSemi }}>
                        {formatDateDisplay(eff.date)}:
                      </Text>{' '}
                      {eff.label}
                    </Text>
                  ))}
                </View>
              </View>
            </GlassSurface>
          ) : null}

          {item.image?.src ? (
            <Image
              source={{ uri: item.image.src }}
              style={[styles.articleImg, { backgroundColor: colors.surfaceMuted }]}
              contentFit="cover"
              cachePolicy="memory-disk"
              accessibilityLabel={item.image.alt || item.title}
            />
          ) : null}

          {/* Summary */}
          {item.summary ? (
            <Text
              style={[
                styles.summary,
                { color: colors.textSecondary, fontSize: Math.round(16 * scale) },
              ]}
            >
              {item.summary}
            </Text>
          ) : null}

          {/* Native Markdown body with ArcSkeleton loader */}
          {loadingMd ? (
            <View style={{ gap: spacing.sm, paddingVertical: spacing.md }}>
              <ArcSkeleton width="92%" height={15} />
              <ArcSkeleton width="100%" height={15} />
              <ArcSkeleton width="84%" height={15} />
              <ArcSkeleton width="96%" height={15} style={{ marginTop: spacing.xs }} />
              <ArcSkeleton width="72%" height={15} />
            </View>
          ) : markdown ? (
            <NativeMarkdownView markdown={markdown} scale={scale} />
          ) : null}

          {/* Related reviews */}
          {relatedReviews.length > 0 ? (
            <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
              <Text style={[styles.subHead, { color: colors.text }]}>Related card reviews</Text>
              {relatedReviews.map((r) => (
                <ArcPressable
                  key={r.slug}
                  onPress={() => router.push(`/cards/${r.slug}` as never)}
                  scaleTo={0.98}
                >
                  <GlassSurface borderRadius={radius.lg} style={styles.sourceRow}>
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: fontFamilies.sansSemi,
                        fontSize: 14,
                        color: colors.text,
                      }}
                    >
                      {r.shortTitle}
                    </Text>
                    <StatusBadge label="Read review" tone="accent" />
                  </GlassSurface>
                </ArcPressable>
              ))}
            </View>
          ) : null}

          {/* Official sources — internal avhishek.in links open natively */}
          {item.sources?.length ? (
            <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
              <Text style={[styles.subHead, { color: colors.text }]}>Official sources</Text>
              {item.sources.map((src) => {
                const isInternal = isInternalAppLink(src.url);
                return (
                  <Pressable
                    key={src.url}
                    onPress={() => smartLink(src.url)}
                    style={[
                      styles.sourceRow,
                      { borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
                    ]}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: fontFamilies.sansMedium,
                        fontSize: 13.5,
                        color: colors.accentText,
                      }}
                      numberOfLines={2}
                    >
                      {src.label}
                    </Text>
                    {isInternal ? (
                      <ChevronRight size={15} color={colors.accentText} />
                    ) : (
                      <ExternalLink size={15} color={colors.accentText} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  progressTrack: { height: 2, width: '100%' },
  progressFill: { height: 2 },
  content: { padding: spacing.lg, gap: spacing.lg },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  headline: {
    fontFamily: fontFamilies.display,
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  datesLine: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  dateText: { fontFamily: fontFamilies.mono, fontSize: 11.5 },
  effectiveGlass: {
    borderRadius: radius.lg,
  },
  effectiveBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
  },
  effTag: { fontFamily: fontFamilies.sansBold, fontSize: 10.5, letterSpacing: 0.5 },
  effLine: { fontFamily: fontFamilies.sans, fontSize: 13.5, lineHeight: 19 },
  articleImg: { width: '100%', height: 200, borderRadius: radius.md },
  summary: { fontFamily: fontFamilies.sansMedium, lineHeight: 24 },
  subHead: { fontFamily: fontFamilies.displaySemi, fontSize: 18 },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    minHeight: 50,
  },
});
