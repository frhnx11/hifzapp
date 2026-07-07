import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/app-background';
import { BRAND } from '@/theme/brand';

import { HomeMenu } from './components/home-menu';

/**
 * App landing screen: the Qur'an backdrop under a black scrim, with the centered
 * gold menu animating in. Tabs are layout placeholders until wired to routes.
 */
export function HomeScreen() {
  return (
    <AppBackground scrimColors={BRAND.scrim}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <HomeMenu />
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
});
