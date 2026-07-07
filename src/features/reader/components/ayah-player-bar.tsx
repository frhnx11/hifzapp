import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BRAND } from '@/theme/brand';

type Props = {
  sura: number;
  ayah: number;
  playing: boolean;
  onToggle: () => void;
  onNext: () => void;
  onClose: () => void;
};

/** Minimal bottom control bar shown while an ayah is selected/playing. */
export function AyahPlayerBar({ sura, ayah, playing, onToggle, onNext, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 10 }]}>
      <Text style={styles.label}>
        Ayah {sura}:{ayah}
      </Text>
      <View style={styles.controls}>
        <Pressable
          onPress={onToggle}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={playing ? 'Pause' : 'Play'}
        >
          <Text style={styles.icon}>{playing ? '⏸' : '▶'}</Text>
        </Pressable>
        <Pressable
          onPress={onNext}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Next ayah"
        >
          <Text style={styles.icon}>⏭</Text>
        </Pressable>
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close player"
        >
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderTopWidth: 1,
    borderTopColor: BRAND.goldHairline,
  },
  label: {
    color: BRAND.goldSoft,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  icon: {
    color: BRAND.gold,
    fontSize: 22,
  },
  close: {
    color: BRAND.goldSoft,
    fontSize: 18,
  },
});
