import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { BankLogo } from '@/shared/ui/bank-logo';
import { triggerSelectionHaptic } from '@/shared/utils/actions';

export interface WalletStackCard {
  id: string;
  bank: string;
  name: string;
  subtitle: string;
  badge?: string;
  imageUrl?: string;
  onPress: () => void;
}

function StackedCardItem({
  card,
  index,
  activeIndex,
  onSelect,
  total,
}: {
  card: WalletStackCard;
  index: number;
  activeIndex: number;
  onSelect: (idx: number) => void;
  total: number;
}) {
  const { colors, isDark } = useTheme();
  const reduced = useReducedMotion();
  const isActive = index === activeIndex;
  const relPos = (index - activeIndex + total) % total;

  const targetY = relPos === 0 ? 0 : Math.min(relPos, 3) * 14;
  const targetScale = relPos === 0 ? 1 : 1 - Math.min(relPos, 3) * 0.045;
  const targetOpacity = relPos > 2 ? 0 : 1 - relPos * 0.14;

  const ty = useSharedValue(targetY);
  const sc = useSharedValue(targetScale);
  const op = useSharedValue(targetOpacity);

  useEffect(() => {
    if (reduced) {
      ty.set(targetY);
      sc.set(targetScale);
      op.set(targetOpacity);
    } else {
      ty.set(withSpring(targetY, { duration: 360, dampingRatio: 0.82 }));
      sc.set(withSpring(targetScale, { duration: 360, dampingRatio: 0.82 }));
      op.set(withSpring(targetOpacity, { duration: 280, dampingRatio: 1 }));
    }
  }, [targetY, targetScale, targetOpacity, reduced, ty, sc, op]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: ty.get() }, { scale: sc.get() }],
    opacity: op.get(),
    zIndex: total - relPos,
  }));

  const palette = isDark ? ['#1E222B', '#14171D'] : ['#181A20', '#2A2E38'];

  return (
    <Animated.View style={[styles.stackCard, animStyle]}>
      <Pressable
        onPress={() => {
          void triggerSelectionHaptic();
          if (isActive) card.onPress();
          else onSelect(index);
        }}
        style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden' }}
        accessibilityRole="button"
        accessibilityLabel={`${card.bank} ${card.name}. ${isActive ? 'Open review' : 'Bring to front'}`}
      >
        <LinearGradient
          colors={palette as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {card.imageUrl ? (
          <Image
            source={{ uri: card.imageUrl }}
            style={[StyleSheet.absoluteFill, { opacity: 0.28 }]}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : null}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0.22)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.74)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.cardInner}>
          <View style={styles.cardTop}>
            <View style={styles.logoChip}>
              <BankLogo bankName={card.bank} size={26} />
              <Text style={styles.bankLabel} numberOfLines={1}>
                {card.bank}
              </Text>
            </View>
            {card.badge ? (
              <View style={[styles.badgePill, { backgroundColor: colors.accent }]}>
                <Text style={[styles.badgeText, { color: colors.accentInk }]}>{card.badge}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.cardBottom}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {card.name}
              </Text>
              <Text style={styles.cardSub} numberOfLines={1}>
                {card.subtitle}
              </Text>
            </View>
            <View style={styles.openCircle}>
              <ChevronRight size={17} color="#FFFFFF" />
            </View>
          </View>
        </View>
        <View pointerEvents="none" style={styles.rimBorder} />
      </Pressable>
    </Animated.View>
  );
}

/**
 * Interactive layered credit-card deck (@uiarc Wallet stack).
 * Tap the front card to open its full native review; tap dots or cycle to flip the deck.
 */
export function ArcWalletStack({ cards }: { cards: WalletStackCard[] }) {
  const { colors } = useTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const deck = cards.slice(0, 4);
  if (deck.length === 0) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.deckArea}>
        {deck.map((card, i) => (
          <StackedCardItem
            key={card.id}
            card={card}
            index={i}
            activeIndex={activeIndex}
            total={deck.length}
            onSelect={setActiveIndex}
          />
        ))}
      </View>
      <View style={styles.dotsRow}>
        {deck.map((card, i) => {
          const active = i === activeIndex;
          return (
            <Pressable
              key={card.id}
              onPress={() => {
                void triggerSelectionHaptic();
                setActiveIndex(i);
              }}
              hitSlop={10}
              accessibilityLabel={`Show ${card.name}`}
              style={[
                styles.dot,
                {
                  width: active ? 22 : 7,
                  backgroundColor: active ? colors.accent : colors.borderStrong,
                },
              ]}
            />
          );
        })}
        <Text style={[styles.hintText, { color: colors.textTertiary }]}>
          Tap front card to open · {activeIndex + 1}/{deck.length}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  deckArea: {
    height: 176,
    position: 'relative',
  },
  stackCard: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 146,
    borderRadius: radius.xl,
    boxShadow: '0 14px 28px rgba(0, 0, 0, 0.24)',
  },
  rimBorder: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  cardInner: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'space-between',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  logoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingRight: 10,
    paddingLeft: 4,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  bankLabel: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 12,
    color: '#FFFFFF',
  },
  badgePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.3,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  cardTitle: {
    fontFamily: fontFamilies.display,
    fontSize: 17.5,
    lineHeight: 21,
    letterSpacing: -0.35,
    color: '#FFFFFF',
  },
  cardSub: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.78)',
  },
  openCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  hintText: {
    marginLeft: 'auto',
    fontFamily: fontFamilies.mono,
    fontSize: 10.5,
  },
});
