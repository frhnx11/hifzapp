import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import LessonsScreen from '@/app/lessons';
import { createLesson } from '@/features/lessons/lessons-data';
import { updateLessonProgress } from '@/services/lessons-db';

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
);

describe('LessonsScreen', () => {
  it('shows the start button and the empty state when there are no lessons', async () => {
    const { getByText } = await render(wrap(<LessonsScreen />));

    expect(getByText('Start New Lesson')).toBeTruthy();
    expect(getByText('No active lessons')).toBeTruthy();
  });

  it('lists persisted lessons and drops the empty state', async () => {
    createLesson({ type: 'surah', number: 36, title: 'Surah Yā-Sīn', startPage: 440 });
    createLesson({ type: 'juz', number: 30, title: 'Juz 30 · ʿAmma', startPage: 582 });
    // Duplicate pick must not create a second row.
    createLesson({ type: 'surah', number: 36, title: 'Surah Yā-Sīn', startPage: 440 });

    const { getByText, getAllByText, queryByText } = await render(wrap(<LessonsScreen />));

    expect(getByText('Juz 30 · ʿAmma')).toBeTruthy();
    expect(getAllByText('Surah Yā-Sīn')).toHaveLength(1);
    expect(queryByText('No active lessons')).toBeNull();
  });

  it('shows ayah progress out of the material total on each card', async () => {
    const yasin = createLesson({
      type: 'surah',
      number: 36,
      title: 'Surah Yā-Sīn',
      startPage: 440,
    });
    updateLessonProgress(yasin.id, 12, 2);
    createLesson({ type: 'surah', number: 18, title: 'Surah Al-Kahf', startPage: 293 });

    const { getByText } = await render(wrap(<LessonsScreen />));

    expect(getByText('12/83')).toBeTruthy(); // resumed Yā-Sīn
    expect(getByText('1/110')).toBeTruthy(); // fresh Al-Kahf
  });

  it('deletes a lesson via the ⋮ menu after confirmation', async () => {
    createLesson({ type: 'surah', number: 2, title: 'Surah Al-Baqarah', startPage: 2 });

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { getByLabelText, getByText, queryByText } = await render(wrap(<LessonsScreen />));
    expect(getByText('Surah Al-Baqarah')).toBeTruthy();

    await fireEvent.press(getByLabelText('Options for Surah Al-Baqarah'));
    expect(alertSpy).toHaveBeenCalledWith(
      'Delete lesson',
      expect.stringContaining('Surah Al-Baqarah'),
      expect.anything(),
    );

    // Simulate the user tapping "Delete" in the confirmation dialog.
    const buttons = alertSpy.mock.calls[0]?.[2] as AlertButton[];
    const deleteButton = buttons.find((b) => b.text === 'Delete');
    await act(() => {
      deleteButton?.onPress?.();
    });

    expect(queryByText('Surah Al-Baqarah')).toBeNull();
    alertSpy.mockRestore();
  });
});
