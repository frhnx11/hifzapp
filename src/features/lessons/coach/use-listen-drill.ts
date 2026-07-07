import { useCallback, useEffect, useRef, useState } from 'react';

export type DrillStatus = 'idle' | 'playing' | 'paused' | 'done';

export type ListenDrillDeps = {
  /** Completed sequence-listens needed to finish the drill. */
  reps: number;
  /** Ayahs in the sequence played per rep (1 = a single ayah). */
  sequenceLength: number;
  /** True on renders where the current audio playback just completed. */
  didJustFinish: boolean;
  /** Whether the playback that just finished was started by this drill. */
  ownsPlayback: () => boolean;
  /** Claim ownership and play the sequence's `index`-th ayah from the start. */
  playAt: (index: number) => void;
  pauseAudio: () => void;
  resumeAudio: () => void;
};

export type ListenDrill = {
  count: number;
  status: DrillStatus;
  /** Play/pause button behaviour: idle/done → (re)start, playing → pause, paused → resume. */
  toggle: () => void;
  /** Replay button: reset to 0 and start listening again. */
  restart: () => void;
  /** Back to a fresh 0-count idle state WITHOUT starting playback (new ayah/step). */
  reset: () => void;
  /** Called when something else takes over the player (e.g. a manual ayah tap). */
  interrupt: () => void;
};

/**
 * The "listen N times" drill over a sequence of ayahs: plays the sequence in
 * order (ayah by ayah), counts a rep each time the WHOLE sequence completes,
 * and repeats until `reps` — then stops (`done`). Playback ownership is checked
 * so manually played ayahs never advance the drill.
 */
export function useListenDrill({
  reps,
  sequenceLength,
  didJustFinish,
  ownsPlayback,
  playAt,
  pauseAudio,
  resumeAudio,
}: ListenDrillDeps): ListenDrill {
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState<DrillStatus>('idle');
  /** Position within the sequence for the rep currently playing. */
  const seqPos = useRef(0);

  // Each finish must be handled exactly once, even if unrelated state changes
  // re-run the effect while `didJustFinish` is still true.
  const finishConsumed = useRef(false);

  // This effect is an external-event handler: it reacts to the audio player
  // (an external system) reporting a finished playback via `didJustFinish`.
  // Updating drill state in response is the sanctioned use of setState here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!didJustFinish) {
      finishConsumed.current = false;
      return;
    }
    if (finishConsumed.current || status !== 'playing' || !ownsPlayback()) return;
    finishConsumed.current = true;

    if (seqPos.current < sequenceLength - 1) {
      // Mid-sequence: play the next ayah of this rep.
      seqPos.current += 1;
      playAt(seqPos.current);
      return;
    }

    // Whole sequence completed → one rep done.
    seqPos.current = 0;
    const next = count + 1;
    setCount(next);
    if (next >= reps) {
      setStatus('done');
    } else {
      playAt(0);
    }
  }, [didJustFinish, status, count, reps, sequenceLength, ownsPlayback, playAt]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const start = useCallback(() => {
    setCount(0);
    setStatus('playing');
    seqPos.current = 0;
    playAt(0);
  }, [playAt]);

  const toggle = useCallback(() => {
    if (status === 'playing') {
      pauseAudio();
      setStatus('paused');
    } else if (status === 'paused') {
      // If the player still holds our ayah, resume it; if something else was
      // played in between, start the current rep over.
      if (ownsPlayback()) {
        resumeAudio();
      } else {
        seqPos.current = 0;
        playAt(0);
      }
      setStatus('playing');
    } else {
      start();
    }
  }, [status, pauseAudio, resumeAudio, ownsPlayback, playAt, start]);

  const interrupt = useCallback(() => {
    setStatus((current) => (current === 'playing' ? 'paused' : current));
  }, []);

  const reset = useCallback(() => {
    setCount(0);
    setStatus('idle');
    seqPos.current = 0;
  }, []);

  return { count, status, toggle, restart: start, reset, interrupt };
}
