import type { ConfigContext, ExpoConfig } from 'expo/config';

const SITE_BASE_URL = process.env.EXPO_PUBLIC_SITE_URL || 'https://avhishek.in';
const RAW_CONTENT_URL =
  process.env.EXPO_PUBLIC_RAW_CONTENT_URL ||
  'https://raw.githubusercontent.com/theavhishek/abhishek-credit-cards/main';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Avhishek',
  slug: 'avhishek',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'avhishek',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'in.avhishek.app',
    associatedDomains: ['applinks:avhishek.in'],
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'in.avhishek.app',
    versionCode: 1,
    allowBackup: false,
    predictiveBackGestureEnabled: true,
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#141416',
      monochromeImage: './assets/images/monochrome-icon.png',
    },
    permissions: ['android.permission.INTERNET'],
    blockedPermissions: [
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.READ_CONTACTS',
      'android.permission.READ_SMS',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        category: ['BROWSABLE', 'DEFAULT'],
        data: [
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/card-reviews' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/bank-accounts' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/updates' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/recap' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/movie-offers' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/cred-slice-deals' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/bank-support' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/support' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/pay-credit-card-bill' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/credit-card-upi-id' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/calculator' },
          { scheme: 'https', host: 'avhishek.in', pathPrefix: '/tools' },
        ],
      },
    ],
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-sqlite',
    'expo-web-browser',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon-light.png',
        imageWidth: 120,
        resizeMode: 'contain',
        backgroundColor: '#FAFAFA',
        dark: {
          image: './assets/images/splash-icon-dark.png',
          backgroundColor: '#0A0B0C',
        },
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: '#FC6E20',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: false,
          enableProguardInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    siteBaseUrl: SITE_BASE_URL,
    rawContentUrl: RAW_CONTENT_URL,
  },
});
