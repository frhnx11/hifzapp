import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import { MonthCalendar } from '../components/month-calendar';

describe('MonthCalendar', () => {
  const counts = new Map([
    ['2030-01-05', 12],
    ['2030-01-20', 3],
  ]);

  it('renders the month title, day squares, and per-day counts', async () => {
    const { getByText, getByLabelText, queryByText } = await render(
      <MonthCalendar
        year={2030}
        month={1}
        counts={counts}
        onPrev={jest.fn<() => void>()}
        onNext={jest.fn<() => void>()}
        todayKey="2030-01-20"
      />,
    );

    expect(getByText('January 2030')).toBeTruthy();
    expect(getByText('31')).toBeTruthy(); // last day square exists
    expect(getByLabelText('January 5: 12 ayahs')).toBeTruthy();
    expect(getByLabelText('January 20: 3 ayahs')).toBeTruthy();
    expect(queryByText('0')).toBeNull(); // empty days show no count
  });

  it('navigates months', async () => {
    const onPrev = jest.fn<() => void>();
    const onNext = jest.fn<() => void>();
    const { getByLabelText } = await render(
      <MonthCalendar year={2030} month={1} counts={new Map()} onPrev={onPrev} onNext={onNext} />,
    );

    await fireEvent.press(getByLabelText('Previous month'));
    expect(onPrev).toHaveBeenCalled();
    await fireEvent.press(getByLabelText('Next month'));
    expect(onNext).toHaveBeenCalled();
  });
});
