import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BRAND } from '@/theme/brand';

export type SegmentOption<K extends string> = {
  key: K;
  label: string;
};

type SegmentedTabsProps<K extends string> = {
  options: readonly SegmentOption<K>[];
  value: K;
  onChange: (key: K) => void;
};

/** Glassy segmented switcher: gold-filled active segment, gold text inactive. */
export function SegmentedTabs<K extends string>({
  options,
  value,
  onChange,
}: SegmentedTabsProps<K>) {
  return (
    <View style={styles.track}>
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.key)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    backgroundColor: BRAND.tabFill,
    gap: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: BRAND.gold,
  },
  label: {
    color: BRAND.gold,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  labelActive: {
    color: '#0B0F0E',
  },
});
