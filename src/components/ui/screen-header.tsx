import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BRAND } from '@/theme/brand';

type ScreenHeaderProps = {
  title: string;
};

/** Shared subpage header: a gold back chevron, a centered uppercase title, and a
 * balancing spacer so the title stays centered. Sits over `AppBackground`. */
export function ScreenHeader({ title }: ScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => router.back()}
        hitSlop={12}
        style={styles.side}
      >
        <Text style={styles.backChevron}>‹</Text>
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {/* Spacer mirroring the back button so the title stays centered. */}
      <View style={styles.side} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
    // Translucent bar so the title stays readable over the background photo.
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderBottomWidth: 1,
    borderBottomColor: BRAND.goldHairline,
  },
  side: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    color: BRAND.gold,
    fontSize: 34,
    lineHeight: 34,
    marginTop: -2,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: BRAND.goldSoft,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
});
