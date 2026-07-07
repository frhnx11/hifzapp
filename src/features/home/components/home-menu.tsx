import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { MenuTab } from '@/components/ui/menu-tab';
import { useTheme } from '@/theme';
import { BRAND } from '@/theme/brand';

import { TAB_ITEMS } from '../constants';

/**
 * The vertically-centered menu: a small gold wordmark above a stack of tabs that
 * stagger in on mount (each fades and rises, ~80 ms apart). Tabs with a `route`
 * navigate on tap; the rest are placeholders for now.
 */
export function HomeMenu() {
  const theme = useTheme();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeIn.duration(700)} style={styles.header}>
        <View style={styles.wordmarkPanel}>
          <Text style={[styles.wordmark, { fontFamily: theme.fonts.serif }]}>Hifz Easy</Text>
          <View style={styles.rule} />
        </View>
      </Animated.View>

      <View style={styles.tabs}>
        {TAB_ITEMS.map((item, index) => {
          const route = item.route;
          return (
            <Animated.View
              key={item.key}
              entering={FadeInDown.delay(120 + index * 80)
                .springify()
                .damping(18)
                .stiffness(140)}
            >
              <MenuTab label={item.label} onPress={route ? () => router.push(route) : undefined} />
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 64,
  },
  header: {
    alignItems: 'center',
  },
  wordmarkPanel: {
    // Glassy backdrop so the wordmark reads clearly over the photo.
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 20,
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
  },
  wordmark: {
    color: BRAND.goldSoft,
    fontSize: 34,
    letterSpacing: 8,
    textTransform: 'uppercase',
  },
  rule: {
    width: 52,
    height: 1,
    backgroundColor: BRAND.goldHairline,
  },
  tabs: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: 14,
  },
});
