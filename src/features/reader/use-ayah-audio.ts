import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { type AudioWindow, ayahAudioUrl } from './audio';

export type AyahAudio = {
  /** Load and play an ayah's recitation — optionally only a window of it. */
  play: (sura: number, ayah: number, window?: AudioWindow | null) => void;
  pause: () => void;
  resume: () => void;
  playing: boolean;
  /** True on the render where the current playback (or window) just finished. */
  didJustFinish: boolean;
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

/** Thin wrapper over expo-audio for per-ayah playback, with support for
 * playing just a window (segment) of the ayah's MP3. */
export function useAyahAudio(): AyahAudio {
  const player = useAudioPlayer(undefined, { updateInterval: 50 });
  const status = useAudioPlayerStatus(player);

  /** End of the active window (seconds), when playing a segment. */
  const windowEnd = useRef<number | null>(null);
  const [windowFinished, setWindowFinished] = useState(false);

  const play = useCallback(
    (sura: number, ayah: number, window?: AudioWindow | null) => {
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
    },
    [player],
  );

  // Synthesize the finish event for window playback: stop at the window end.
  // (External-system sync: reacting to the audio player's position updates.)
  useEffect(() => {
    const end = windowEnd.current;
    if (end === null || windowFinished) return;
    if (status.playing && status.currentTime >= end) {
      player.pause();
      setWindowFinished(true);
    }
  }, [status.currentTime, status.playing, windowFinished, player]);

  const pause = useCallback(() => {
    player.pause();
  }, [player]);

  const resume = useCallback(() => {
    player.play();
  }, [player]);

  return {
    play,
    pause,
    resume,
    playing: status.playing,
    didJustFinish: status.didJustFinish || windowFinished,
  };
}
