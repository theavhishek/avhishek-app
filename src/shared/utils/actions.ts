import { useCallback } from 'react';
import { Alert, Linking, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';

import { isSafeActionUrl, isSafeWebUrl, mapWebsitePathToAppRoute } from '../utils/links';

export async function openWebLink(url: string): Promise<void> {
  if (!isSafeWebUrl(url)) {
    Alert.alert('Unsupported link', 'Only secure HTTPS links can be opened.');
    return;
  }
  try {
    await WebBrowser.openBrowserAsync(url, {
      toolbarColor: '#0A0B0C',
      controlsColor: '#FC6E20',
      showTitle: true,
    });
  } catch {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Could not open link', url);
    }
  }
}

export function isInternalAppLink(rawUrl: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  const isInternalPath =
    trimmed.startsWith('/') || /^https?:\/\/(?:www\.|cards\.)?avhishek\.in(?:\/|$)/i.test(trimmed);
  if (!isInternalPath) return false;
  return Boolean(mapWebsitePathToAppRoute(trimmed));
}

/**
 * Keeps users inside the native app whenever a link points to an avhishek.in
 * page or relative path that has a native screen. Only genuine third-party
 * destinations (bank MITC PDFs, RBI portal, affiliate links, WhatsApp) open
 * in a secure in-app Custom Tab.
 */
export function useSmartLink() {
  const router = useRouter();
  return useCallback(
    async (rawUrl: string) => {
      if (!rawUrl) return;
      const trimmed = rawUrl.trim();
      const isInternalPath =
        trimmed.startsWith('/') ||
        /^https?:\/\/(?:www\.|cards\.)?avhishek\.in(?:\/|$)/i.test(trimmed);
      if (isInternalPath) {
        const mapped = mapWebsitePathToAppRoute(trimmed);
        if (mapped) {
          router.push(mapped as never);
          return;
        }
      }
      await openWebLink(trimmed);
    },
    [router],
  );
}

export async function openActionUri(uri: string, fallbackMessage?: string): Promise<void> {
  if (!isSafeActionUrl(uri)) {
    Alert.alert('Unsupported action', fallbackMessage || 'Cannot open this destination.');
    return;
  }
  try {
    await Linking.openURL(uri);
  } catch {
    Alert.alert(
      'No app available',
      fallbackMessage || 'Copy the detail manually to use it in your preferred app.',
    );
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    if (Platform.OS !== 'web') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    return true;
  } catch {
    return false;
  }
}

export async function triggerLightHaptic(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore unsupported haptic hardware.
  }
}

export async function triggerSelectionHaptic(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Ignore unsupported haptic hardware.
  }
}

export async function triggerSuccessHaptic(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore unsupported haptic hardware.
  }
}

export async function shareCanonicalUrl(title: string, url: string): Promise<void> {
  if (!isSafeWebUrl(url)) return;
  try {
    await Share.share({
      title,
      message: `${title}\n${url}`,
      url: Platform.OS === 'ios' ? url : undefined,
    });
  } catch {
    // User dismissed or share unavailable.
  }
}
