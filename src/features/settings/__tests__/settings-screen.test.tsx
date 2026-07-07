import { describe, expect, it } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import SettingsScreen from '@/app/settings';
import { getRepSettings } from '@/services/lessons-db';

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
);

describe('SettingsScreen', () => {
  it('renders the three repetition sliders with current values', async () => {
    const { getByText, getByLabelText } = await render(wrap(<SettingsScreen />));

    expect(getByText('Repetitions')).toBeTruthy();
    expect(getByText('New ayah')).toBeTruthy();
    expect(getByText('Two-ayah merge')).toBeTruthy();
    expect(getByText('Other merges')).toBeTruthy();
    expect(getByLabelText('New ayah slider')).toBeTruthy();
    expect(getByLabelText('Other merges: 3 times')).toBeTruthy();
  });

  it('commits a slider change to the store', async () => {
    const { getByLabelText } = await render(wrap(<SettingsScreen />));

    await fireEvent(getByLabelText('New ayah slider'), 'slidingComplete', 8);
    expect(getRepSettings().listen).toBe(8);
  });
});
