import type { ExpoConfig } from 'expo/config';

/**
 * Typed Expo app configuration (single source of truth, replaces app.json).
 * `com.hifzapp.app` is the store identifier for both platforms.
 */
const config: ExpoConfig = {
  name: 'Hifz Easy',
  slug: 'hifzeasy',
  owner: 'frhnxapps47',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'hifzapp',
  userInterfaceStyle: 'dark',
  // Root window color behind all screens — prevents white frames during
  // transitions and the splash-to-app seam (matches darkColors.background).
  backgroundColor: '#0B0F0E',
  platforms: ['ios', 'android'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.hifzapp.app',
    icon: './assets/expo.icon',
  },
  android: {
    package: 'com.hifzapp.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    // Playback only — we don't record. Drop the mic permission and the
    // background-playback foreground service so the manifest stays minimal
    // and the Play Data-safety story is trivial. Audio pauses on screen lock.
    [
      'expo-audio',
      { recordAudioAndroid: false, microphonePermission: false, enableBackgroundPlayback: false },
    ],
    'expo-sqlite',
    // Strip unused, Play-flagged permissions (e.g. SYSTEM_ALERT_WINDOW) that the
    // Android prebuild template adds, so they never ship in the release AAB.
    './plugins/with-removed-permissions',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#208AEF',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    eas: {
      projectId: 'cf8b9663-290a-4e9d-92bb-d9c79c3afd65',
    },
  },
};

export default config;
