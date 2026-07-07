import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/app-background';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BRAND } from '@/theme/brand';

import { RepsSlider } from './components/reps-slider';
import { setRepSetting, useRepSettings } from './settings-data';

/** App configuration. Changes apply instantly — including in-progress lessons. */
export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const reps = useRepSettings();

  return (
    <AppBackground scrimColors={BRAND.scrim}>
      <StatusBar style="light" />
      <ScreenHeader title="Settings" />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sectionIntro}>
          <Text style={styles.sectionTitle}>Repetitions</Text>
          <Text style={styles.sectionHint}>How many times each step is listened to.</Text>
        </View>

        <RepsSlider
          label="New ayah"
          description="Hearing an ayah for the first time."
          value={reps.listen}
          onCommit={(v) => setRepSetting('listen', v)}
        />
        <RepsSlider
          label="Two-ayah merge"
          description="Joining an ayah with the previous one."
          value={reps.pairJoin}
          onCommit={(v) => setRepSetting('pairJoin', v)}
        />
        <RepsSlider
          label="Other merges"
          description="Longer joins: halfway back, from the chapter start, and chapter merges."
          value={reps.otherJoins}
          onCommit={(v) => setRepSetting('otherJoins', v)}
        />
      </ScrollView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 14,
  },
  sectionIntro: {
    // Glassy backdrop so the section text reads clearly over the photo.
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 4,
  },
  sectionTitle: {
    color: BRAND.gold,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  sectionHint: {
    color: BRAND.ivory,
    opacity: 0.75,
    fontSize: 13,
    lineHeight: 18,
  },
});
