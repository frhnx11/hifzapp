import { describe, expect, it } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import QuranScreen from '@/app/quran';

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
);

describe('QuranScreen', () => {
  it('defaults to the juz list with both segment tabs visible', async () => {
    const { getByText, getByLabelText } = await render(wrap(<QuranScreen />));

    expect(getByText('The Holy Quran')).toBeTruthy();
    expect(getByLabelText('By Juz')).toBeTruthy();
    expect(getByLabelText('By Surah')).toBeTruthy();
    expect(getByText('1 · Alif-Lām-Mīm')).toBeTruthy();
    expect(getByText('2 · Sayaqūl')).toBeTruthy();
  });

  it('switches to the surah list', async () => {
    const { getByText, getByLabelText, queryByText } = await render(wrap(<QuranScreen />));

    await fireEvent.press(getByLabelText('By Surah'));
    expect(getByText('1 · Al-Fātiḥah')).toBeTruthy();
    expect(getByText('2 · Al-Baqarah')).toBeTruthy();
    expect(queryByText('1 · Alif-Lām-Mīm')).toBeNull();

    await fireEvent.press(getByLabelText('By Juz'));
    expect(getByText('1 · Alif-Lām-Mīm')).toBeTruthy();
  });
});
