import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/error-boundary';
import { ThemeProvider } from '@/theme';

// Keep the native splash screen visible until the app is ready to render.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    // No async bootstrapping yet — reveal the app on first mount.
    void SplashScreen.hideAsync();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ErrorBoundary>
            <StatusBar style="auto" />
            <Stack
              screenOptions={{
                headerShown: false,
                // Symmetric iOS-style parallax slide for push AND pop, so going
                // back feels as smooth as going in (Android's default pop is an
                // abrupt system fade). Includes swipe-back on iOS.
                animation: 'ios_from_right',
                gestureEnabled: true,
                // Dark screen containers so transition frames never expose a
                // white surface (matches darkColors.background).
                contentStyle: { backgroundColor: '#0B0F0E' },
              }}
            />
          </ErrorBoundary>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = { root: { flex: 1 } } as const;
