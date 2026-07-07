import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { AppBackground } from '@/components/ui/app-background';
import { MenuTab } from '@/components/ui/menu-tab';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BRAND } from '@/theme/brand';

/** First step of creating a lesson: pick whether it covers a juz or a surah. */
export function ChooseLessonTypeScreen() {
  const router = useRouter();

  return (
    <AppBackground scrimColors={BRAND.scrim}>
      <StatusBar style="light" />
      <ScreenHeader title="New Lesson" />

      <View style={styles.content}>
        <Text style={styles.prompt}>What would you like to memorize?</Text>
        <View style={styles.options}>
          <MenuTab label="Choose by Juz" onPress={() => router.push('/lessons/new/juz')} />
          <MenuTab label="Choose by Surah" onPress={() => router.push('/lessons/new/surah')} />
        </View>
      </View>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    gap: 28,
    // Keep the visual center a touch above true center (header offsets it).
    paddingBottom: 96,
  },
  prompt: {
    textAlign: 'center',
    color: BRAND.ivory,
    fontSize: 17,
    letterSpacing: 0.5,
  },
  options: {
    gap: 14,
  },
});
