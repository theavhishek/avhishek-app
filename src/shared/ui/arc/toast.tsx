import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Info } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/shared/theme';
import { fontFamilies, radius, spacing } from '@/shared/theme/tokens';

import { GlassSurface } from './glass';
import { ARC_EASE_OUT } from './motion';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info';
}

const ToastContext = createContext<{
  showToast: (message: string, tone?: 'success' | 'info') => void;
}>({ showToast: () => {} });

const TOAST_ENTER = FadeInDown.duration(260).easing(ARC_EASE_OUT);
const TOAST_EXIT = FadeOutDown.duration(200).easing(ARC_EASE_OUT);

/**
 * Floating Liquid Glass toast provider (@uiarc Toast).
 */
export function ArcToastProvider({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'info' = 'success') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ id: Date.now(), message, tone });
    timerRef.current = setTimeout(() => setToast(null), 2200);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <Animated.View
          key={toast.id}
          pointerEvents="none"
          entering={TOAST_ENTER}
          exiting={TOAST_EXIT}
          style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 86 }]}
        >
          <GlassSurface strong borderRadius={radius.pill} style={styles.pill}>
            <View style={styles.row}>
              {toast.tone === 'success' ? (
                <CheckCircle2 size={17} color={colors.success} />
              ) : (
                <Info size={17} color={colors.accentText} />
              )}
              <Text style={[styles.text, { color: colors.text }]} numberOfLines={2}>
                {toast.message}
              </Text>
            </View>
          </GlassSurface>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useArcToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
    zIndex: 999,
  },
  pill: {
    maxWidth: '94%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
  },
  text: {
    fontFamily: fontFamilies.sansSemi,
    fontSize: 13.5,
  },
});
