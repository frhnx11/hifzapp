import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, type ListRenderItemInfo, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/app-background';
import { MenuTab } from '@/components/ui/menu-tab';
import { ScreenHeader } from '@/components/ui/screen-header';
import { JUZ_ITEMS } from '@/features/quran/constants';
import { SURAH_ITEMS } from '@/features/quran/surahs';
import { BRAND } from '@/theme/brand';

import { SearchBar } from './components/search-bar';
import { createLesson, type LessonType } from './lessons-data';

type PickItem = {
  number: number;
  name: string;
  startPage: number;
  /** Persisted lesson title, e.g. "Juz 30 · ʿAmma" / "Surah Yā-Sīn". */
  title: string;
};

const JUZ_PICKS: readonly PickItem[] = JUZ_ITEMS.map((j) => ({
  number: j.number,
  name: j.name,
  startPage: j.page,
  title: `Juz ${j.number} · ${j.name}`,
}));

const SURAH_PICKS: readonly PickItem[] = SURAH_ITEMS.map((s) => ({
  number: s.number,
  name: s.name,
  startPage: s.startPage,
  title: `Surah ${s.name}`,
}));

/** Fold diacritics/special letters so "kahf" matches "Al-Kahf", "yasin" → "Yā-Sīn". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʿʾ'’-]/g, '')
    .toLowerCase();
}

type PickLessonScreenProps = {
  type: LessonType;
};

/**
 * Searchable list of all 30 juz or 114 surahs (same gold tab design). Picking
 * one persists it as an active lesson and opens the mushaf reader at its first
 * page. Re-picking an existing lesson just reopens it — no duplicates.
 */
export function PickLessonScreen({ type }: PickLessonScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const allItems = type === 'juz' ? JUZ_PICKS : SURAH_PICKS;

  const items = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return allItems;
    return allItems.filter((item) => normalize(item.name).includes(q) || String(item.number) === q);
  }, [allItems, query]);

  const pick = useCallback(
    (item: PickItem) => {
      const lesson = createLesson({
        type,
        number: item.number,
        title: item.title,
        startPage: item.startPage,
      });
      // Collapse the creation flow (chooser + picker) before opening the reader,
      // so back from the reader lands on the Lessons list — not "Choose by …".
      router.dismissTo('/lessons');
      router.push({
        pathname: '/reader/[page]',
        params: { page: String(lesson.startPage), lesson: lesson.id },
      });
    },
    [router, type],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<PickItem>) => (
      <MenuTab label={`${item.number} · ${item.name}`} onPress={() => pick(item)} />
    ),
    [pick],
  );

  return (
    <AppBackground scrimColors={BRAND.scrim}>
      <StatusBar style="light" />
      <ScreenHeader title={type === 'juz' ? 'Choose Juz' : 'Choose Surah'} />

      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={type === 'juz' ? 'Search juz' : 'Search surah'}
        />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.number)}
        renderItem={renderItem}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.empty}>No matches for “{query.trim()}”</Text>}
      />
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 14,
  },
  listContent: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    gap: 14,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: 40,
    color: BRAND.ivory,
    opacity: 0.7,
    fontSize: 16,
  },
});
