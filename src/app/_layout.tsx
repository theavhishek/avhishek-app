import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { GeistMono_500Medium } from '@expo-google-fonts/geist-mono/500Medium';
import { GeistMono_600SemiBold } from '@expo-google-fonts/geist-mono/600SemiBold';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AvhishekThemeProvider, useTheme } from '@/shared/theme';
import { fontFamilies } from '@/shared/theme/tokens';
import { ArcToastProvider } from '@/shared/ui/arc';
import { mapWebsitePathToAppRoute } from '@/shared/utils/links';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore when splash screen is not supported (e.g., web).
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

function DeepLinkBridge() {
  const router = useRouter();
  useEffect(() => {
    const handleUrl = (rawUrl: string | null) => {
      if (!rawUrl || !rawUrl.includes('avhishek.in')) return;
      const mapped = mapWebsitePathToAppRoute(rawUrl);
      if (mapped && mapped !== '/') {
        router.push(mapped as never);
      }
    };
    Linking.getInitialURL()
      .then(handleUrl)
      .catch(() => {});
    const sub = Linking.addEventListener('url', (event) => handleUrl(event.url));
    return () => sub.remove();
  }, [router]);
  return null;
}

function RootNavigator() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <DeepLinkBridge />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerTitleStyle: {
            fontFamily: fontFamilies.displaySemi,
            fontSize: 18,
            color: colors.text,
          },
          contentStyle: { backgroundColor: colors.background },
          animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="search" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="cards/[slug]" options={{ title: 'Review' }} />
        <Stack.Screen name="updates/[slug]" options={{ title: 'Update' }} />
        <Stack.Screen name="recap/[slug]" options={{ title: 'Monthly Recap' }} />
        <Stack.Screen name="tools/pay-bill" options={{ title: 'Pay Card Bill' }} />
        <Stack.Screen name="tools/upi-id" options={{ title: 'Card Bill UPI ID' }} />
        <Stack.Screen name="tools/support" options={{ title: 'Bank Support' }} />
        <Stack.Screen name="tools/loan-emi" options={{ title: 'Loan EMI Calculator' }} />
        <Stack.Screen name="tools/no-cost-emi" options={{ title: 'No-Cost EMI Check' }} />
        <Stack.Screen name="tools/tx-charges" options={{ title: 'Transaction Charges' }} />
        <Stack.Screen name="notifications" options={{ title: 'Alerts & Notifications' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="legal/[page]" options={{ title: 'Information' }} />
        <Stack.Screen
          name="onboarding"
          options={{
            title: 'Select Your Cards',
            presentation: 'modal',
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    Geist_700Bold,
    GeistMono_400Regular,
    GeistMono_500Medium,
    GeistMono_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: '#0A0B0C' }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AvhishekThemeProvider>
            <ArcToastProvider>
              <RootNavigator />
            </ArcToastProvider>
          </AvhishekThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
