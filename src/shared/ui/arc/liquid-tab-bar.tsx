import { useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Bookmark, CreditCard, Home, Tag, Wrench } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ComponentProps } from 'react';
import type { Tabs } from 'expo-router';

import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';
import { triggerSelectionHaptic } from '@/shared/utils/actions';

import { GlassSurface } from './glass';
import { ARC_EASE_IN_OUT } from './motion';

export type LiquidTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function TabGlyph({
  routeName,
  color,
  focused,
}: {
  routeName: string;
  color: string;
  focused: boolean;
}) {
  const strokeWidth = focused ? 2.3 : 1.9;
  const size = 21;
  switch (routeName) {
    case 'index':
      return <Home size={size} color={color} strokeWidth={strokeWidth} />;
    case 'cards':
      return <CreditCard size={size} color={color} strokeWidth={strokeWidth} />;
    case 'offers':
      return <Tag size={size} color={color} strokeWidth={strokeWidth} />;
    case 'tools':
      return <Wrench size={size} color={color} strokeWidth={strokeWidth} />;
    case 'saved':
      return <Bookmark size={size} color={color} strokeWidth={strokeWidth} />;
    default:
      return <Home size={size} color={color} strokeWidth={strokeWidth} />;
  }
}

/**
 * Floating Liquid Glass Bottom Tab Bar (@uiarc Liquid tab bar).
 * Features a UI-thread gliding lens indicator, crisp specular rim, subtle icon pop,
 * selection haptics, and automatic hide when the soft keyboard opens.
 */
export function LiquidTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets: propInsets,
}: LiquidTabBarProps) {
  const { colors, isDark } = useTheme();
  const safeInsets = useSafeAreaInsets();
  const insets = propInsets ?? safeInsets;
  const reduced = useReducedMotion();
  const [layouts, setLayouts] = useState<Record<number, { x: number; width: number }>>({});
  const [kbOpen, setKbOpen] = useState(false);

  const lensX = useSharedValue(0);
  const lensW = useSharedValue(0);
  const placed = useSharedValue(0);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setKbOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    const l = layouts[state.index];
    if (!l) return;
    if (placed.get() === 0 || reduced) {
      lensX.set(l.x);
      lensW.set(l.width);
      placed.set(1);
    } else {
      lensX.set(withTiming(l.x, { duration: 220, easing: ARC_EASE_IN_OUT }));
      lensW.set(withSpring(l.width, { duration: 280, dampingRatio: 0.9 }));
    }
  }, [state.index, layouts, reduced, lensX, lensW, placed]);

  const lensStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lensX.get() }],
    width: lensW.get(),
    opacity: lensW.get() > 0 ? 1 : 0,
  }));

  if (kbOpen) return null;

  const onTabLayout = (idx: number) => (e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    setLayouts((prev) => {
      if (prev[idx]?.x === x && prev[idx]?.width === width) return prev;
      return { ...prev, [idx]: { x, width } };
    });
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 8) + 4 }]}
    >
      <GlassSurface strong intensity={68} borderRadius={radius.pill} style={styles.capsule}>
        <View style={styles.row} accessibilityRole="tablist">
          <Animated.View
            pointerEvents="none"
            style={[
              styles.lens,
              {
                backgroundColor: isDark ? 'rgba(252, 110, 32, 0.22)' : 'rgba(252, 110, 32, 0.14)',
                borderColor: isDark ? 'rgba(252, 110, 32, 0.35)' : 'rgba(252, 110, 32, 0.22)',
              },
              lensStyle,
            ]}
          />
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const opts = descriptors[route.key]?.options;
            const label =
              typeof opts?.tabBarLabel === 'string'
                ? opts.tabBarLabel
                : typeof opts?.title === 'string'
                  ? opts.title
                  : route.name;

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                void triggerSelectionHaptic();
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({ type: 'tabLongPress', target: route.key });
            };

            const tint = focused ? colors.accentText : colors.textSecondary;

            return (
              <Pressable
                key={route.key}
                onLayout={onTabLayout(index)}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
                style={styles.item}
              >
                <TabGlyph routeName={route.name} color={tint} focused={focused} />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: tint,
                      fontFamily: focused ? fontFamilies.sansSemi : fontFamilies.sansMedium,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: 0,
  },
  capsule: {
    borderRadius: radius.pill,
  },
  row: {
    flexDirection: 'row',
    position: 'relative',
    paddingHorizontal: 5,
    paddingVertical: 5,
    alignItems: 'center',
  },
  lens: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 0,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  item: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: radius.pill,
  },
  label: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
});
