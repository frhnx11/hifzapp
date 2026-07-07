import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, type ListRenderItemInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/app-background';
import { MenuTab } from '@/components/ui/menu-tab';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedTabs } from '@/components/ui/segmented-tabs';
import { BRAND } from '@/theme/brand';

import { JUZ_ITEMS } from './constants';
import { SURAH_ITEMS } from './surahs';

type BrowseMode = 'juz' | 'surah';

type BrowseItem = {
  number: number;
  name: string;
  page: number;
};

const JUZ_BROWSE: readonly BrowseItem[] = JUZ_ITEMS.map((j) => ({
  number: j.number,
  name: j.name,
  page: j.page,
}));

const SURAH_BROWSE: readonly BrowseItem[] = SURAH_ITEMS.map((s) => ({
  number: s.number,
  name: s.name,
  page: s.startPage,
}));

const SEGMENTS = [
  { key: 'juz', label: 'By Juz' },
  { key: 'surah', label: 'By Surah' },
] as const;

/**
 * "The Holy Quran" browser: switch between the 30 juz and the 114 surahs; each
 * entry opens the mushaf reader at its first page (free reading, no lesson).
 */
export function QuranScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<BrowseMode>('juz');

  const items = useMemo(() => (mode === 'juz' ? JUZ_BROWSE : SURAH_BROWSE), [mode]);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<BrowseItem>) => (
      <Animated.View
        entering={FadeInDown.delay(Math.min(index, 8) * 60)
          .springify()
          .damping(18)
          .stiffness(150)}
      >
        <MenuTab
          label={`${item.number} · ${item.name}`}
          onPress={() =>
            router.push({ pathname: '/reader/[page]', params: { page: String(item.page) } })
          }
        />
      </Animated.View>
    ),
    [router],
  );

  return (
    <AppBackground scrimColors={BRAND.scrim}>
      <StatusBar style="light" />
      <ScreenHeader title="The Holy Quran" />

      <View style={styles.segmentWrap}>
        <SegmentedTabs options={SEGMENTS} value={mode} onChange={setMode} />
      </View>

      <FlatList
        // Reset scroll + entrance animations when switching segments.
        key={mode}
        data={items}
        keyExtractor={(item) => `${mode}-${item.number}`}
        renderItem={renderItem}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      />
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  segmentWrap: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 14,
  },
  listContent: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 2,
    gap: 14,
  },
});
