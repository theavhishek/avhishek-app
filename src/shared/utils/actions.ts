import { Alert, Linking, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';

import { isSafeActionUrl, isSafeWebUrl } from '../utils/links';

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
