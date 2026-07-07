/**
 * Per-ayah recitation audio (Mishary Alafasy), served verse-by-verse from
 * quran.com's CDN — the SAME files the bundled word/segment timestamps were
 * measured against, so segment windows line up exactly.
 */

import rawSegmentAudio from './data/segment-audio.json';

/** Reciter path segment on the CDN. Swappable later via a reciter picker
 * (segment timings are reciter-specific and must be regenerated with it). */
export const RECITER = 'Alafasy';

const AUDIO_BASE = 'https://verses.quran.com';

const pad3 = (n: number) => String(n).padStart(3, '0');

/** MP3 URL for a single ayah, e.g. surah 2 ayah 5 → `.../002005.mp3`. */
export function ayahAudioUrl(sura: number, ayah: number): string {
  return `${AUDIO_BASE}/${RECITER}/mp3/${pad3(sura)}${pad3(ayah)}.mp3`;
}

/** A playback window within an ayah's MP3, in milliseconds. */
export type AudioWindow = { startMs: number; endMs: number };

// { "2:255": [[startMs, endMs], ...] } — only multi-segment ayahs.
const segmentAudio = rawSegmentAudio as unknown as Record<string, [number, number][]>;

/**
 * The audio window covering segments `fromSeg..toSeg` (1-based, inclusive) of
 * an ayah, or null when no timing data exists (caller falls back to the
 * whole-ayah audio).
 */
export function segmentAudioWindow(
  sura: number,
  ayah: number,
  fromSeg: number,
  toSeg: number,
): AudioWindow | null {
  const windows = segmentAudio[`${sura}:${ayah}`];
  const first = windows?.[fromSeg - 1];
  const last = windows?.[toSeg - 1];
  if (!first || !last) return null;
  return { startMs: first[0], endMs: last[1] };
}
