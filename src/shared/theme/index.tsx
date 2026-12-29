import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { darkColors, lightColors, type ResolvedScheme, type ThemeColors } from './tokens';
import { usePreferencesStore } from '../storage/store';

interface ThemeContextValue {
  colors: ThemeColors;
  scheme: ResolvedScheme;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: lightColors,
  scheme: 'light',
  isDark: false,
});

export function AvhishekThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const themeMode = usePreferencesStore((s) => s.themeMode);

  const value = useMemo<ThemeContextValue>(() => {
    const scheme: ResolvedScheme =
      themeMode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : themeMode;
    return {
      colors: scheme === 'dark' ? darkColors : lightColors,
      scheme,
      isDark: scheme === 'dark',
    };
  }, [systemScheme, themeMode]);

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
