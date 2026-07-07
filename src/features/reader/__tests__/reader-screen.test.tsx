import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { ReaderScreen } from '@/features/reader';
import { createLesson, updateLessonProgress } from '@/services/lessons-db';

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
);

describe('ReaderScreen', () => {
  it('opens at the requested page and shows the page indicator', async () => {
    const { getByText } = await render(wrap(<ReaderScreen initialPage={1} />));

    expect(getByText('1 / 604')).toBeTruthy();
  });

  it('resumes a lesson on the saved slide', async () => {
    const lesson = createLesson({
      type: 'surah',
      number: 36,
      title: 'Surah Yā-Sīn',
      startPage: 440,
    });
    // Ayah 3 of Yā-Sīn, second slide ("Your turn" recite step).
    updateLessonProgress(lesson.id, 3, 1);

    const { getByText } = await render(
      wrap(<ReaderScreen initialPage={lesson.startPage} lessonId={lesson.id} />),
    );

    expect(getByText('Ayah 36:3 · Step 2 of 6')).toBeTruthy();
    expect(getByText('Your turn')).toBeTruthy();
  });

  it('starts fresh lessons on the first slide', async () => {
    const lesson = createLesson({
      type: 'surah',
      number: 67,
      title: 'Surah Al-Mulk',
      startPage: 562,
    });

    const { getByText } = await render(
      wrap(<ReaderScreen initialPage={lesson.startPage} lessonId={lesson.id} />),
    );

    expect(getByText(/Ayah 67:1 · Step 1 of/)).toBeTruthy();
    expect(getByText('Listen closely')).toBeTruthy();
  });
});
