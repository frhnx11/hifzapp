/* eslint-disable react-hooks/immutability -- Reanimated SharedValue writes (`.value = …`) in
   event handlers are the library's intended API, not React state mutation. */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { BRAND } from '@/theme/brand';

type MenuTabProps = {
  label: string;
  /** Fired on tap. Defaults to a no-op — some tabs are placeholders for now. */
  onPress?: (() => void) | undefined;
  /** Optional accessory rendered at the right edge instead of the chevron. */
  trailing?: ReactNode;
};

const noop = () => {};

/**
 * A single stylish menu pill: translucent black glass, gold hairline border,
 * uppercase gold label and a trailing chevron. Springs slightly on press. Shared
 * across the home menu and the Qur'an list.
 */
export function MenuTab({ label, onPress = noop, trailing }: MenuTabProps) {
  const progress = useSharedValue(0);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [BRAND.tabFill, BRAND.tabFillPressed],
    ),
    borderColor: interpolateColor(progress.value, [0, 1], [BRAND.goldHairline, BRAND.goldSoft]),
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={() => {
        progress.value = withTiming(1, { duration: 120 });
        scale.value = withTiming(0.97, { duration: 120 });
      }}
      onPressOut={() => {
        progress.value = withTiming(0, { duration: 220 });
        scale.value = withSpring(1, { damping: 14, stiffness: 180 });
      }}
    >
      <Animated.View style={[styles.tab, animatedStyle]}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {trailing ?? <Text style={styles.chevron}>›</Text>}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    backgroundColor: BRAND.tabFill,
    shadowColor: BRAND.gold,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  label: {
    flexShrink: 1,
    color: BRAND.gold,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  chevron: {
    color: BRAND.gold,
    fontSize: 22,
    lineHeight: 22,
    marginLeft: 12,
    opacity: 0.9,
  },
});
