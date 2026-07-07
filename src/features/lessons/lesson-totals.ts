/**
 * Total ayah counts per surah and per juz, derived from the bundled mushaf
 * bounds data in a single pass (no hardcoded tables). Used for the "12/83"
 * progress display on lesson cards; the juz boundaries here are also the
 * ground truth for where each juz ends.
 */

import { pageAyahs } from '@/features/reader/ayah-data';
import { TOTAL_PAGES } from '@/features/reader/constants';

import { JUZ_ITEMS } from '../quran/constants';
import type { Lesson } from './lessons-data';

type Totals = {
  bySurah: Map<number, number>;
  byJuz: Map<number, number>;
};

let cache: Totals | null = null;

function computeTotals(): Totals {
  const bySurah = new Map<number, number>();
  const byJuz = new Map<number, number>();

  // Juz k starts at the first ayah listed on its start page (same rule the
  // lessons use). Key those starts so the walk below can switch juz.
  const juzStartKeys = new Map<string, number>();
  for (const juz of JUZ_ITEMS) {
    const first = pageAyahs(juz.page)[0];
    if (first) juzStartKeys.set(`${first.sura}:${first.ayah}`, juz.number);
  }

  let previousKey = '';
  let currentJuz = 0;
  for (let page = 1; page <= TOTAL_PAGES; page++) {
    for (const entry of pageAyahs(page)) {
      const key = `${entry.sura}:${entry.ayah}`;
      if (key === previousKey) continue; // page-spanning continuation
      previousKey = key;

      const juzHere = juzStartKeys.get(key);
      if (juzHere !== undefined) currentJuz = juzHere;

      bySurah.set(entry.sura, (bySurah.get(entry.sura) ?? 0) + 1);
      if (currentJuz > 0) byJuz.set(currentJuz, (byJuz.get(currentJuz) ?? 0) + 1);
    }
  }
  return { bySurah, byJuz };
}

function totals(): Totals {
  cache ??= computeTotals();
  return cache;
}

/** Total ayahs in a surah (1–114). */
export function surahAyahTotal(sura: number): number {
  return totals().bySurah.get(sura) ?? 0;
}

/** Total ayahs in a juz (1–30). */
export function juzAyahTotal(juz: number): number {
  return totals().byJuz.get(juz) ?? 0;
}

/**
 * The `"sura:ayah"` key of the FIRST ayah of the juz after `juz` — i.e. where
 * this juz ends. Returns undefined for juz 30 (runs to the end of the mushaf).
 * Used to bound a juz lesson's chapter walk (`computeChapters` `stopBeforeKey`).
 */
export function nextJuzStartKey(juz: number): string | undefined {
  const next = JUZ_ITEMS.find((j) => j.number === juz + 1);
  if (!next) return undefined;
  const first = pageAyahs(next.page)[0];
  return first ? `${first.sura}:${first.ayah}` : undefined;
}

/** Total ayahs covered by a lesson's material. */
export function lessonAyahTotal(lesson: Pick<Lesson, 'type' | 'number'>): number {
  return lesson.type === 'surah' ? surahAyahTotal(lesson.number) : juzAyahTotal(lesson.number);
}
