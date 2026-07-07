import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/app-background';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BRAND } from '@/theme/brand';

import { RepsSlider } from './components/reps-slider';
import { resetAllData, setRepSetting, useRepSettings } from './settings-data';

const FEEDBACK_EMAIL = 'farhanmd3141@gmail.com';

/** App configuration. Changes apply instantly — including in-progress lessons. */
export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const reps = useRepSettings();
  const [confirmVisible, setConfirmVisible] = useState(false);

  const openFeedbackEmail = useCallback(() => {
    Linking.openURL(`mailto:${FEEDBACK_EMAIL}?subject=Hifz%20Easy%20feedback`).catch(() => {});
  }, []);

  const performReset = useCallback(() => {
    resetAllData();
    setConfirmVisible(false);
  }, []);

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

        <View style={styles.resetSection}>
          <Text style={styles.sectionTitle}>Reset</Text>
          <Text style={styles.sectionHint}>
            Erase all lessons, tracker history, and restore settings to their defaults.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset to defaults"
            onPress={() => setConfirmVisible(true)}
            style={({ pressed }) => [styles.resetButton, pressed && styles.resetButtonPressed]}
          >
            <Text style={styles.resetButtonText}>Reset to Defaults</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Send feedback to ${FEEDBACK_EMAIL}`}
          onPress={openFeedbackEmail}
          style={({ pressed }) => [styles.feedbackBox, pressed && styles.feedbackBoxPressed]}
        >
          <Text style={styles.feedbackLabel}>Send your feedback to:</Text>
          <Text style={styles.feedbackEmail}>{FEEDBACK_EMAIL}</Text>
        </Pressable>
      </ScrollView>

      {/* On-brand confirmation (replaces the native white alert). */}
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setConfirmVisible(false)}
      >
        <Pressable style={styles.modalScrim} onPress={() => setConfirmVisible(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Reset to Defaults</Text>
            <Text style={styles.modalMessage}>
              This erases all lessons, tracker history, and settings. This cannot be undone.
            </Text>
            <View style={styles.modalButtons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                onPress={() => setConfirmVisible(false)}
                style={({ pressed }) => [
                  styles.modalButton,
                  styles.modalCancel,
                  pressed && styles.modalCancelPressed,
                ]}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm reset"
                onPress={performReset}
                style={({ pressed }) => [
                  styles.modalButton,
                  styles.modalConfirm,
                  pressed && styles.modalConfirmPressed,
                ]}
              >
                <Text style={styles.modalConfirmText}>Reset</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  resetSection: {
    marginTop: 18,
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 12,
  },
  resetButton: {
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BRAND.gold,
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
  },
  resetButtonPressed: {
    backgroundColor: BRAND.tabFillPressed,
  },
  resetButtonText: {
    color: BRAND.gold,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalScrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(12, 12, 14, 0.98)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    paddingTop: 24,
    paddingBottom: 18,
    paddingHorizontal: 24,
    gap: 10,
  },
  modalTitle: {
    color: BRAND.ivory,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  modalMessage: {
    color: BRAND.ivory,
    opacity: 0.75,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  modalButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  modalCancel: {
    borderColor: BRAND.goldHairline,
    backgroundColor: 'transparent',
  },
  modalCancelPressed: {
    backgroundColor: 'rgba(245, 239, 224, 0.06)',
  },
  modalCancelText: {
    color: BRAND.goldSoft,
    fontSize: 15,
    fontWeight: '600',
  },
  modalConfirm: {
    borderColor: BRAND.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.10)',
  },
  modalConfirmPressed: {
    backgroundColor: BRAND.tabFillPressed,
  },
  modalConfirmText: {
    color: BRAND.gold,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  feedbackBox: {
    marginTop: 14,
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 4,
  },
  feedbackBoxPressed: {
    backgroundColor: 'rgba(24, 20, 8, 0.72)',
  },
  feedbackLabel: {
    color: BRAND.ivory,
    opacity: 0.75,
    fontSize: 13,
  },
  feedbackEmail: {
    color: BRAND.gold,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
