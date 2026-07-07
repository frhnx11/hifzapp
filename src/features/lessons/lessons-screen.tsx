import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/app-background';
import { MenuTab } from '@/components/ui/menu-tab';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BRAND } from '@/theme/brand';

import { StartLessonButton } from './components/start-lesson-button';
import { lessonAyahTotal } from './lesson-totals';
import { deleteLesson, type Lesson, useLessons } from './lessons-data';

/**
 * Lessons home: a "Start New Lesson" call-to-action above the user's active
 * lessons (persisted on-device). Tapping a lesson reopens the mushaf reader at
 * its material's first page.
 */
export function LessonsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const lessons = useLessons();

  const confirmDelete = useCallback((lesson: Lesson) => {
    Alert.alert('Delete lesson', `Delete “${lesson.title}”? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteLesson(lesson.id) },
    ]);
  }, []);

  return (
    <AppBackground scrimColors={BRAND.scrim}>
      <StatusBar style="light" />
      <ScreenHeader title="Lessons" />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <StartLessonButton onPress={() => router.push('/lessons/new')} />

        {lessons.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No active lessons</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {lessons.map((lesson) => (
              <MenuTab
                key={lesson.id}
                label={lesson.title}
                onPress={() =>
                  router.push({
                    pathname: '/reader/[page]',
                    params: { page: String(lesson.startPage), lesson: lesson.id },
                  })
                }
                trailing={
                  <View style={styles.cardTrailing}>
                    <Text style={styles.progressText}>
                      {lesson.progressPosition}/{lessonAyahTotal(lesson)}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Options for ${lesson.title}`}
                      hitSlop={12}
                      onPress={() => confirmDelete(lesson)}
                    >
                      <Text style={styles.menuDots}>⋮</Text>
                    </Pressable>
                  </View>
                }
              />
            ))}
          </View>
        )}
      </ScrollView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
    gap: 20,
  },
  list: {
    gap: 14,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    color: BRAND.ivory,
    opacity: 0.7,
    fontSize: 16,
    letterSpacing: 0.5,
  },
  menuDots: {
    color: BRAND.gold,
    fontSize: 22,
    lineHeight: 22,
    paddingHorizontal: 4,
    opacity: 0.9,
  },
  cardTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: 12,
  },
  progressText: {
    color: BRAND.goldSoft,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
    opacity: 0.85,
  },
});
