import { describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { type ListenDrillDeps, useListenDrill } from '../use-listen-drill';

type Recorder = {
  /** Sequence indices played, in order. */
  played: number[];
  paused: number;
  resumed: number;
  owner: 'manual' | 'drill';
};

function makeDeps(
  recorder: Recorder,
  didJustFinish: boolean,
  { reps = 3, sequenceLength = 1 } = {},
): ListenDrillDeps {
  return {
    reps,
    sequenceLength,
    didJustFinish,
    ownsPlayback: () => recorder.owner === 'drill',
    playAt: (index: number) => {
      recorder.owner = 'drill';
      recorder.played.push(index);
    },
    pauseAudio: () => {
      recorder.paused += 1;
    },
    resumeAudio: () => {
      recorder.resumed += 1;
    },
  };
}

describe('useListenDrill', () => {
  it('counts completed listens, replays until reps, then stops as done', async () => {
    const rec: Recorder = { played: [], paused: 0, resumed: 0, owner: 'manual' };
    const { result, rerender } = await renderHook(
      (props: ListenDrillDeps) => useListenDrill(props),
      { initialProps: makeDeps(rec, false) },
    );

    await act(() => result.current.toggle()); // start
    expect(result.current.status).toBe('playing');
    expect(rec.played).toEqual([0]);

    await rerender(makeDeps(rec, true)); // listen 1 done → replay
    expect(result.current.count).toBe(1);
    await rerender(makeDeps(rec, false));
    await rerender(makeDeps(rec, true)); // listen 2 done → replay
    expect(result.current.count).toBe(2);
    await rerender(makeDeps(rec, false));
    await rerender(makeDeps(rec, true)); // listen 3 done → done
    expect(result.current.count).toBe(3);
    expect(result.current.status).toBe('done');
    expect(rec.played).toEqual([0, 0, 0]);
  });

  it('plays a multi-ayah sequence per rep, counting only full passes', async () => {
    const rec: Recorder = { played: [], paused: 0, resumed: 0, owner: 'manual' };
    const opts = { reps: 2, sequenceLength: 2 };
    const { result, rerender } = await renderHook(
      (props: ListenDrillDeps) => useListenDrill(props),
      { initialProps: makeDeps(rec, false, opts) },
    );

    await act(() => result.current.toggle()); // start → plays index 0
    await rerender(makeDeps(rec, true, opts)); // ayah 0 finished → plays index 1, no rep yet
    expect(result.current.count).toBe(0);
    await rerender(makeDeps(rec, false, opts));
    await rerender(makeDeps(rec, true, opts)); // ayah 1 finished → rep 1, replay from 0
    expect(result.current.count).toBe(1);
    await rerender(makeDeps(rec, false, opts));
    await rerender(makeDeps(rec, true, opts)); // ayah 0 finished → index 1
    await rerender(makeDeps(rec, false, opts));
    await rerender(makeDeps(rec, true, opts)); // ayah 1 finished → rep 2 → done
    expect(result.current.count).toBe(2);
    expect(result.current.status).toBe('done');
    expect(rec.played).toEqual([0, 1, 0, 1]);
  });

  it('never counts the same finish twice', async () => {
    const rec: Recorder = { played: [], paused: 0, resumed: 0, owner: 'manual' };
    const { result, rerender } = await renderHook(
      (props: ListenDrillDeps) => useListenDrill(props),
      { initialProps: makeDeps(rec, false) },
    );

    await act(() => result.current.toggle());
    await rerender(makeDeps(rec, true));
    await rerender(makeDeps(rec, true)); // still the same finish
    expect(result.current.count).toBe(1);
  });

  it('ignores finishes of playback it does not own (manual taps)', async () => {
    const rec: Recorder = { played: [], paused: 0, resumed: 0, owner: 'manual' };
    const { result, rerender } = await renderHook(
      (props: ListenDrillDeps) => useListenDrill(props),
      { initialProps: makeDeps(rec, false) },
    );

    await act(() => result.current.toggle());
    rec.owner = 'manual'; // a manual tap replaced the drill's playback
    await rerender(makeDeps(rec, true));
    expect(result.current.count).toBe(0);
  });

  it('pauses, resumes, restarts, and resets', async () => {
    const rec: Recorder = { played: [], paused: 0, resumed: 0, owner: 'manual' };
    const { result, rerender } = await renderHook(
      (props: ListenDrillDeps) => useListenDrill(props),
      { initialProps: makeDeps(rec, false) },
    );

    await act(() => result.current.toggle()); // start
    await act(() => result.current.toggle()); // pause
    expect(result.current.status).toBe('paused');
    expect(rec.paused).toBe(1);

    await act(() => result.current.toggle()); // resume (drill still owns playback)
    expect(result.current.status).toBe('playing');
    expect(rec.resumed).toBe(1);

    await rerender(makeDeps(rec, true)); // one listen done
    expect(result.current.count).toBe(1);

    await act(() => result.current.restart());
    expect(result.current.count).toBe(0);
    expect(result.current.status).toBe('playing');

    const playedBefore = rec.played.length;
    await act(() => result.current.reset());
    expect(result.current.count).toBe(0);
    expect(result.current.status).toBe('idle');
    expect(rec.played.length).toBe(playedBefore); // reset does not start playback
  });
});
