import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from '@/app/index';
import { ThemeProvider } from '@/theme';

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('HomeScreen', () => {
  it('renders the menu tabs over the background', async () => {
    const { getByText } = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <HomeScreen />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    expect(getByText('Lessons')).toBeTruthy();
    expect(getByText('The Holy Quran')).toBeTruthy();
  });
});
