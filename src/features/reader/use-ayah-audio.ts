import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { type AudioWindow, ayahAudioUrl } from './audio';

export type AyahAudio = {
  /** Load and play an ayah's recitation — optionally only a window of it. */
  play: (sura: number, ayah: number, window?: AudioWindow | null) => void;
  pause: () => void;
  resume: () => void;
  /** Re-attempt the last play() (used by the "no internet" retry button). */
  retry: () => void;
  playing: boolean;
  /** True on the render where the current playback (or window) just finished. */
  didJustFinish: boolean;
  /** True when the recitation audio failed to load/start (e.g. no internet). */
  error: boolean;
};

/**
 * Stop segment playback this many ms BEFORE the window's nominal end. The stop
 * is poll-based (status interval + pause latency), which otherwise overruns
 * into the next segment's first letters; the waqf pause silence is part of the
 * previous word's timestamp, so this margin trims silence, not recitation.
 * Tuning knob: raise if bleed is still audible, lower if endings clip.
 */
const STOP_EARLY_MS = 175;

/** Never let the margin shrink a window below this playable length. */
const MIN_WINDOW_MS = 250;

/** If playback hasn't started within this long after play(), treat it as a
 * load failure (no internet / 404) rather than letting the drill hang forever. */
const LOAD_TIMEOUT_MS = 8000;

/** Thin wrapper over expo-audio for per-ayah playback, with support for
 * playing just a window (segment) of the ayah's MP3, plus load-failure
 * detection so a dropped network can't silently stall a lesson. */
export function useAyahAudio(): AyahAudio {
  const player = useAudioPlayer(undefined, { updateInterval: 50 });
  const status = useAudioPlayerStatus(player);

  /** End of the active window (seconds), when playing a segment. */
  const windowEnd = useRef<number | null>(null);
  const [windowFinished, setWindowFinished] = useState(false);

  const [error, setError] = useState(false);
  const lastPlay = useRef<{
    sura: number;
    ayah: number;
    window: AudioWindow | null | undefined;
  } | null>(null);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearWatchdog = useCallback(() => {
    if (watchdog.current) {
      clearTimeout(watchdog.current);
      watchdog.current = null;
    }
  }, []);

  const play = useCallback(
    (sura: number, ayah: number, window?: AudioWindow | null) => {
      lastPlay.current = { sura, ayah, window };
      setError(false);
      setWindowFinished(false);
      windowEnd.current = window
        ? Math.max(window.endMs - STOP_EARLY_MS, window.startMs + MIN_WINDOW_MS) / 1000
        : null;
      player.replace({ uri: ayahAudioUrl(sura, ayah) });
      if (window) {
        void (async () => {
          try {
            await player.seekTo(window.startMs / 1000);
          } catch {
            // Seek can fail before the source is ready — playing from the
            // start of the ayah is an acceptable degradation.
          }
          player.play();
        })();
      } else {
        player.play();
      }
      // Arm the load watchdog: cleared as soon as playback actually starts.
      clearWatchdog();
      watchdog.current = setTimeout(() => {
        setError(true);
        try {
          player.pause();
        } catch {
          // Pausing a never-loaded source can throw — safe to ignore.
        }
      }, LOAD_TIMEOUT_MS);
    },
    [player, clearWatchdog],
  );

  // Playback actually started → the load succeeded; cancel the watchdog.
  useEffect(() => {
    if (status.playing) clearWatchdog();
  }, [status.playing, clearWatchdog]);

  // Cancel the watchdog if the component unmounts mid-load.
  useEffect(() => clearWatchdog, [clearWatchdog]);

  // Synthesize the finish event for window playback: stop at the window end, or
  // on a natural finish if the clip ends before the window does.
  // (External-system sync: reacting to the audio player's position updates.)
  useEffect(() => {
    const end = windowEnd.current;
    if (end === null || windowFinished) return;
    if ((status.playing && status.currentTime >= end) || status.didJustFinish) {
      player.pause();
      setWindowFinished(true);
    }
  }, [status.currentTime, status.playing, status.didJustFinish, windowFinished, player]);

  const pause = useCallback(() => {
    player.pause();
  }, [player]);

  const resume = useCallback(() => {
    player.play();
  }, [player]);

  const retry = useCallback(() => {
    const last = lastPlay.current;
    if (last) play(last.sura, last.ayah, last.window);
  }, [play]);

  return {
    play,
    pause,
    resume,
    retry,
    playing: status.playing,
    didJustFinish: status.didJustFinish || windowFinished,
    error,
  };
}
