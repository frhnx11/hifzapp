/* eslint-disable react-hooks/immutability -- Reanimated SharedValue writes (`.value = …`) in
   event handlers are the library's intended API, not React state mutation. */
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { BRAND } from '@/theme/brand';

type CoachButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  /** Accessibility label (the buttons are icon-only). */
  label: string;
  onPress: () => void;
  /** `primary` = big filled gold (play/pause); `secondary` = glassy dark. */
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
};

/** Circular icon button with a springy press and a light haptic tick. */
export function CoachButton({
  icon,
  label,
  onPress,
  variant = 'secondary',
  disabled = false,
}: CoachButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const primary = variant === 'primary';
  const size = primary ? 68 : 52;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPressIn={() => {
        scale.value = withSpring(0.88, { damping: 14, stiffness: 300 });
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 220 });
      }}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.base,
          { width: size, height: size, borderRadius: size / 2 },
          primary ? styles.primary : styles.secondary,
          disabled && styles.disabled,
          animatedStyle,
        ]}
      >
        <Ionicons name={icon} size={primary ? 30 : 22} color={primary ? '#0B0F0E' : BRAND.gold} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: BRAND.gold,
    shadowColor: BRAND.gold,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  secondary: {
    backgroundColor: BRAND.tabFill,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
  },
  disabled: {
    opacity: 0.35,
  },
});
