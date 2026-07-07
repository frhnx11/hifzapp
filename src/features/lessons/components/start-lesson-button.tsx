import { Pressable, StyleSheet, Text } from 'react-native';

import { BRAND } from '@/theme/brand';

type Props = {
  onPress?: () => void;
};

const noop = () => {};

/** Primary call-to-action: a filled gold pill that starts a new lesson. */
export function StartLessonButton({ onPress = noop }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Start new lesson"
      onPress={onPress}
      style={({ pressed }) => [styles.button, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Text style={styles.plus}>＋</Text>
      <Text style={styles.label}>Start New Lesson</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 18,
    backgroundColor: BRAND.gold,
    shadowColor: BRAND.gold,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  plus: {
    color: '#0B0F0E',
    fontSize: 20,
    fontWeight: '700',
    marginTop: -2,
  },
  label: {
    color: '#0B0F0E',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
