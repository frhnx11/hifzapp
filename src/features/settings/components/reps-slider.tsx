import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { REPS_MAX, REPS_MIN } from '@/services/lessons-db';
import { BRAND } from '@/theme/brand';

type RepsSliderProps = {
  label: string;
  description: string;
  value: number;
  onCommit: (value: number) => void;
};

/** Themed 1–10 slider row: label + description, live value badge in gold. */
export function RepsSlider({ label, description, value, onCommit }: RepsSliderProps) {
  // Show the value live while dragging; the store commits on release.
  const [dragValue, setDragValue] = useState<number | null>(null);
  const shown = dragValue ?? value;

  return (
    <View style={styles.row}>
      <View style={styles.textCol}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value} accessibilityLabel={`${label}: ${shown} times`}>
            {shown}×
          </Text>
        </View>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Slider
        accessibilityLabel={`${label} slider`}
        minimumValue={REPS_MIN}
        maximumValue={REPS_MAX}
        step={1}
        value={value}
        onValueChange={(v: number) => setDragValue(v)}
        onSlidingComplete={(v: number) => {
          setDragValue(null);
          onCommit(v);
        }}
        minimumTrackTintColor={BRAND.gold}
        maximumTrackTintColor={BRAND.goldHairline}
        thumbTintColor={BRAND.goldSoft}
        style={styles.slider}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    backgroundColor: BRAND.tabFill,
    gap: 8,
  },
  textCol: {
    gap: 4,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    color: BRAND.ivory,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  value: {
    color: BRAND.gold,
    fontSize: 18,
    fontWeight: '800',
  },
  description: {
    color: BRAND.ivory,
    opacity: 0.6,
    fontSize: 13,
    lineHeight: 18,
  },
  slider: {
    marginHorizontal: -8,
  },
});
