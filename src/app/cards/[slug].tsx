import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Share2,
} from 'lucide-react-native';

import { formatDateDisplay } from '@/shared/formatting/dates';
import { useLiveContent } from '@/shared/sync/hooks';
import { reviewsData } from '@/shared/sync/repository';
import { usePreferencesStore } from '@/shared/storage/store';
import { useTheme } from '@/shared/theme';
import { READING_SCALE_MULTIPLIER, fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { BankLogo } from '@/shared/ui/bank-logo';
import { StructuredSectionView } from '@/shared/ui/article-content';
import {
  ActionButton,
  EmptyState,
  Hairline,
  IconTapButton,
  StatusBadge,
} from '@/shared/ui/primitives';
import { openWebLink, shareCanonicalUrl } from '@/shared/utils/actions';

export default function CardReviewDetailRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const { data } = useLiveContent();

  const readingScale = usePreferencesStore((s) => s.readingScale);
  const savedReviews = usePreferencesStore((s) => s.savedReviews);
  const toggleSavedReview = usePreferencesStore((s) => s.toggleSavedReview);
  const recordReading = usePreferencesStore((s) => s.recordReading);

  const review = useMemo(() => reviewsData.find((r) => r.slug === slug), [slug]);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (review) {
      recordReading({
        kind: 'review',
        slug: review.slug,
        title: review.shortTitle,
        subtitle: `${review.category} · ${review.readTime} min read`,
        progress: 0.25,
      });
    }
  }, [review, recordReading]);

  const relatedUpdates = useMemo(() => {
    if (!review) return [];
    return data.updates.filter((u) => (u.reviews || []).includes(review.slug));
  }, [data.updates, review]);

  if (!review) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState
          title="Review not found"
          message="This review may have been renamed or removed from avhishek.in."
          actionLabel="Browse all cards"
          onAction={() => router.replace('/cards')}
        />
      </View>
    );
  }

  const isSaved = savedReviews.includes(review.slug);
  const scale = READING_SCALE_MULTIPLIER[readingScale];

  const toggleSec = (id: string) => setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: review.kind === 'account' ? 'Account Review' : 'Card Review',
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconTapButton
                accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save review'}
                onPress={() => toggleSavedReview(review.slug)}
              >
                <Bookmark
                  size={20}
                  color={isSaved ? colors.accentText : colors.text}
                  fill={isSaved ? colors.accentText : 'none'}
                />
              </IconTapButton>
              <IconTapButton
                accessibilityLabel="Share canonical link"
                onPress={() => shareCanonicalUrl(review.title, review.canonicalUrl)}
              >
                <Share2 size={20} color={colors.text} />
              </IconTapButton>
            </View>
          ),
        }}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl + 24 }}>
        {review.imageUrl ? (
          <Image
            source={{ uri: review.imageUrl }}
            style={[styles.heroImg, { backgroundColor: colors.surfaceMuted }]}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : null}

        <View style={styles.content}>
          <View style={styles.metaRow}>
            {review.bankLogoUrl ? (
              <BankLogo bankName={review.title} logoUrl={review.bankLogoUrl} size={32} />
            ) : null}
            <StatusBadge
              label={review.kind === 'account' ? 'Bank Account' : review.category}
              tone={review.kind === 'account' ? 'info' : 'accent'}
            />
            <Text style={[styles.metaMono, { color: colors.textTertiary }]}>
              {review.readTime} min · Updated {formatDateDisplay(review.updated)}
            </Text>
          </View>

          <Text style={[styles.headline, { color: colors.text }]} accessibilityRole="header">
            {review.title}
          </Text>

          {review.feeSummary ? (
            <View
              style={[
                styles.feeBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.feeLabel, { color: colors.textTertiary }]}>
                FEES & KEY NUMBERS
              </Text>
              <Text style={[styles.feeVal, { color: colors.text }]} selectable>
                {review.feeSummary}
              </Text>
            </View>
          ) : null}

          {/* Verdict upfront */}
          {review.verdict ? (
            <View
              style={[
                styles.verdictBox,
                { backgroundColor: colors.accentSoft, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.verdictLabel, { color: colors.accentText }]}>QUICK VERDICT</Text>
              <Text
                style={[
                  styles.verdictText,
                  { color: colors.text, fontSize: Math.round(15 * scale) },
                ]}
              >
                {review.verdict}
              </Text>
            </View>
          ) : null}

          {/* Affiliate / Apply CTAs preserved verbatim from avhishek.in */}
          {review.applyLinks.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {review.applyLinks.slice(0, 2).map((link) => (
                <ActionButton
                  key={link.url}
                  label={link.label.replace(/\s*\(opens in a new tab\)/i, '')}
                  onPress={() => openWebLink(link.url)}
                  icon={<ExternalLink size={16} color={colors.accentInk} />}
                />
              ))}
              {review.hasAffiliate ? (
                <Text style={[styles.disclosure, { color: colors.textTertiary }]}>
                  Disclosure: This apply link may earn Abhishek a referral commission at no extra
                  cost to you. It never changes the verdict.
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Related updates automatically synced via reviews: [slug] */}
          {relatedUpdates.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.subTitle, { color: colors.text }]}>
                Latest updates on this card
              </Text>
              <View
                style={[
                  styles.groupBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {relatedUpdates.map((u, idx) => (
                  <View key={u.slug}>
                    {idx > 0 ? <Hairline /> : null}
                    <Pressable
                      onPress={() => router.push(`/updates/${u.slug}` as never)}
                      android_ripple={{ color: colors.ripple }}
                      style={styles.relatedRow}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.relatedDate, { color: colors.danger }]}>
                          {u.category.toUpperCase()} · {formatDateDisplay(u.published)}
                        </Text>
                        <Text
                          style={[styles.relatedTitle, { color: colors.text }]}
                          numberOfLines={2}
                        >
                          {u.title}
                        </Text>
                      </View>
                      <ChevronRight size={17} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Expandable editorial sections */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.subTitle, { color: colors.text }]}>Full review breakdown</Text>
            <View
              style={[
                styles.groupBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {review.sections
                .filter((s) => !/^verdict$/i.test(s.heading))
                .map((sec, idx) => {
                  const isOpen = openIds[sec.id] ?? idx < 2;
                  return (
                    <View key={sec.id}>
                      {idx > 0 ? <Hairline /> : null}
                      <Pressable
                        onPress={() => toggleSec(sec.id)}
                        android_ripple={{ color: colors.ripple }}
                        style={styles.accordionHead}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: isOpen }}
                      >
                        <Text style={[styles.accordionTitle, { color: colors.text }]}>
                          {sec.heading}
                        </Text>
                        {isOpen ? (
                          <ChevronUp size={18} color={colors.textSecondary} />
                        ) : (
                          <ChevronDown size={18} color={colors.textSecondary} />
                        )}
                      </Pressable>
                      {isOpen ? (
                        <View style={styles.accordionBody}>
                          <StructuredSectionView section={sec} scale={scale} />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
            </View>
          </View>

          {/* FAQs */}
          {review.faqs.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.subTitle, { color: colors.text }]}>Frequently asked</Text>
              <View
                style={[
                  styles.groupBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {review.faqs.map((faq, idx) => {
                  const open = Boolean(openFaqs[idx]);
                  return (
                    <View key={idx}>
                      {idx > 0 ? <Hairline /> : null}
                      <Pressable
                        onPress={() => setOpenFaqs((p) => ({ ...p, [idx]: !p[idx] }))}
                        style={styles.accordionHead}
                      >
                        <Text style={[styles.accordionTitle, { color: colors.text }]}>
                          {faq.question}
                        </Text>
                        {open ? (
                          <ChevronUp size={18} color={colors.textSecondary} />
                        ) : (
                          <ChevronDown size={18} color={colors.textSecondary} />
                        )}
                      </Pressable>
                      {open ? (
                        <Text
                          style={[
                            styles.faqAns,
                            { color: colors.textSecondary, fontSize: Math.round(14.5 * scale) },
                          ]}
                        >
                          {faq.answer}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Official sources */}
          {review.officialSources.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.subTitle, { color: colors.text }]}>Official bank sources</Text>
              <View style={{ gap: spacing.sm }}>
                {review.officialSources.map((src) => (
                  <Pressable
                    key={src.url}
                    onPress={() => openWebLink(src.url)}
                    style={[styles.sourceRow, { borderColor: colors.border }]}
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
                    <ExternalLink size={15} color={colors.accentText} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <ActionButton
            label="Open full interactive review on avhishek.in"
            variant="outline"
            onPress={() => openWebLink(review.canonicalUrl)}
            icon={<ExternalLink size={15} color={colors.text} />}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  heroImg: { width: '100%', height: 210 },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  metaMono: {
    fontFamily: fontFamilies.mono,
    fontSize: 11.5,
  },
  headline: {
    fontFamily: fontFamilies.display,
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.5,
  },
  feeBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  feeLabel: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
  feeVal: {
    fontFamily: fontFamilies.monoMedium,
    fontSize: 13.5,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  verdictBox: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  verdictLabel: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
  verdictText: {
    fontFamily: fontFamilies.sansMedium,
    lineHeight: 22,
  },
  disclosure: {
    fontFamily: fontFamilies.sans,
    fontSize: 11.5,
    lineHeight: 16,
  },
  sectionBlock: { gap: spacing.sm },
  subTitle: {
    fontFamily: fontFamilies.displaySemi,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  groupBox: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  relatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    minHeight: 60,
  },
  relatedDate: {
    fontFamily: fontFamilies.monoSemi,
    fontSize: 10.5,
  },
  relatedTitle: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 14,
    lineHeight: 19,
  },
  accordionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    minHeight: 54,
  },
  accordionTitle: {
    flex: 1,
    fontFamily: fontFamilies.sansSemi,
    fontSize: 15,
  },
  accordionBody: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  faqAns: {
    fontFamily: fontFamilies.sans,
    lineHeight: 22,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
  },
});
