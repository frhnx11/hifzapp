import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { type CoachSlide, type DrillControls, LessonCoach } from '../lesson-coach';

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const listenSlide: CoachSlide = {
  kind: 'listen',
  title: 'Listen closely',
  instruction: 'Hear the ayah with full focus — 5 times.',
  reps: 5,
};

const readRangeSlide: CoachSlide = {
  kind: 'read',
  title: 'Connect them',
  instruction: 'Recite ayahs 36:1–2 together from memory. When you are done, tap next.',
};

const makeDrill = (overrides: Partial<DrillControls> = {}): DrillControls => ({
  count: 0,
  status: 'idle',
  onToggle: jest.fn<() => void>(),
  onRestart: jest.fn<() => void>(),
  ...overrides,
});

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
);

describe('LessonCoach', () => {
  it('renders a listen slide with counter and controls, but no back button', async () => {
    const { getByText, getByLabelText, queryByLabelText } = await render(
      wrap(
        <LessonCoach
          slide={listenSlide}
          slideIndex={0}
          slideCount={2}
          ayahLabel="Ayah 36:1"
          drill={makeDrill()}
          onSkip={jest.fn<() => void>()}
        />,
      ),
    );

    expect(getByText('Ayah 36:1 · Step 1 of 2')).toBeTruthy();
    expect(getByText('Listen closely')).toBeTruthy();
    // Counter shows the rep in progress (1-based), so it starts at 1/5.
    expect(getByText('1')).toBeTruthy();
    expect(getByText('/5')).toBeTruthy();
    expect(getByLabelText('Play')).toBeTruthy();
    expect(getByLabelText('Replay slide')).toBeTruthy();
    expect(getByLabelText('Next slide')).toBeTruthy();
    expect(queryByLabelText('Previous slide')).toBeNull();
  });

  it('advances the displayed rep when the next listen starts, holding reps at done', async () => {
    // One rep completed, second playing → shows 2.
    const playing = await render(
      wrap(
        <LessonCoach
          slide={listenSlide}
          slideIndex={0}
          slideCount={2}
          drill={makeDrill({ count: 1, status: 'playing' })}
        />,
      ),
    );
    expect(playing.getByText('2')).toBeTruthy();

    // All reps done → stays at 5.
    const done = await render(
      wrap(
        <LessonCoach
          slide={listenSlide}
          slideIndex={0}
          slideCount={2}
          drill={makeDrill({ count: 5, status: 'done' })}
        />,
      ),
    );
    expect(done.getByText('5')).toBeTruthy();
  });

  it('shows pause while playing and fires the drill callbacks', async () => {
    const drill = makeDrill({ status: 'playing' });
    const { getByLabelText } = await render(
      wrap(<LessonCoach slide={listenSlide} slideIndex={0} slideCount={2} drill={drill} />),
    );

    await fireEvent.press(getByLabelText('Pause'));
    expect(drill.onToggle).toHaveBeenCalled();
    await fireEvent.press(getByLabelText('Replay slide'));
    expect(drill.onRestart).toHaveBeenCalled();
  });

  it('renders a read-range slide without counter or playback controls', async () => {
    const onBack = jest.fn<() => void>();
    const { getByText, getByLabelText, queryByText, queryByLabelText } = await render(
      wrap(
        <LessonCoach
          slide={readRangeSlide}
          slideIndex={3}
          slideCount={4}
          ayahLabel="Ayahs 36:1–2"
          drill={makeDrill()}
          onBack={onBack}
        />,
      ),
    );

    expect(getByText('Ayahs 36:1–2 · Step 4 of 4')).toBeTruthy();
    expect(getByText('Connect them')).toBeTruthy();
    expect(queryByText('/5')).toBeNull();
    expect(queryByLabelText('Play')).toBeNull();
    expect(queryByLabelText('Replay slide')).toBeNull();

    await fireEvent.press(getByLabelText('Previous slide'));
    expect(onBack).toHaveBeenCalled();
    // No onSkip → next is rendered but disabled.
    expect(getByLabelText('Next slide')).toBeTruthy();
  });

  it('collapses to the slim header and expands back', async () => {
    const { getByLabelText } = await render(
      wrap(<LessonCoach slide={listenSlide} slideIndex={0} slideCount={2} drill={makeDrill()} />),
    );

    await fireEvent.press(getByLabelText('Hide coach'));
    expect(getByLabelText('Expand coach')).toBeTruthy();

    await fireEvent.press(getByLabelText('Show coach'));
    expect(getByLabelText('Hide coach')).toBeTruthy();
  });
});
