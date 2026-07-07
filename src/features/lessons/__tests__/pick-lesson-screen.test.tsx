import { describe, expect, it } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { PickLessonScreen } from '@/features/lessons';

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
);

describe('PickLessonScreen', () => {
  it('lists juz entries', async () => {
    const { getByText } = await render(wrap(<PickLessonScreen type="juz" />));
    expect(getByText('Choose Juz')).toBeTruthy();
    expect(getByText('1 · Alif-Lām-Mīm')).toBeTruthy();
  });

  it('filters surahs by search text, ignoring diacritics', async () => {
    const { getByLabelText, getByText, queryByText } = await render(
      wrap(<PickLessonScreen type="surah" />),
    );
    expect(getByText('1 · Al-Fātiḥah')).toBeTruthy();

    await fireEvent.changeText(getByLabelText('Search surah'), 'kahf');
    expect(getByText('18 · Al-Kahf')).toBeTruthy();
    expect(queryByText('1 · Al-Fātiḥah')).toBeNull();

    await fireEvent.changeText(getByLabelText('Search surah'), 'yasin');
    expect(getByText('36 · Yā-Sīn')).toBeTruthy();
  });

  it('filters by number', async () => {
    const { getByLabelText, getByText, queryByText } = await render(
      wrap(<PickLessonScreen type="juz" />),
    );
    await fireEvent.changeText(getByLabelText('Search juz'), '30');
    expect(getByText('30 · ʿAmma')).toBeTruthy();
    expect(queryByText('1 · Alif-Lām-Mīm')).toBeNull();
  });
});
