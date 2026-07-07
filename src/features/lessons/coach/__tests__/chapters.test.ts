import { describe, expect, it } from '@jest/globals';

import { JUZ_ITEMS } from '@/features/quran/constants';
import { type AyahBounds, pageAyahs } from '@/features/reader/ayah-data';

import { juzAyahTotal, nextJuzStartKey } from '../../lesson-totals';
import { computeChapters } from '../chapters';

/** Synthetic page builder: ayahs as [sura, ayah, startLine, endLine]. */
function page(entries: [number, number, number, number][]): AyahBounds[] {
  return entries.map(([sura, ayah, startLine, endLine]) => ({
    sura,
    ayah,
    startLine,
    endLine,
    lines: [],
  }));
}

const briefly = (chapters: ReturnType<typeof computeChapters>) =>
  chapters.map((c) => c.map((e) => `${e.ayah.sura}:${e.ayah.ayah}`).join(','));

describe('computeChapters (synthetic pages)', () => {
  it('closes each chapter at the ayah end closest to its 3-line window', () => {
    const pages: Record<number, AyahBounds[]> = {
      1: page([
        [1, 1, 1, 2],
        [1, 2, 2, 2], // window 1–3: next end (4) overshoots by 1, 2 undershoots by 1 → tie → earlier
        [1, 3, 3, 4],
        [1, 4, 4, 6], // window 3–5 (starts L3): end 4 (d1) vs 6 (d1) → tie → earlier
        [1, 5, 6, 8],
      ]),
    };
    const chapters = computeChapters(1, 1, 1, 3, { getPage: (p) => pages[p] ?? [] });
    expect(briefly(chapters)).toEqual(['1:1,1:2', '1:3', '1:4']);
  });

  it('a single long ayah fills its own chapter', () => {
    const pages: Record<number, AyahBounds[]> = {
      1: page([
        [1, 1, 1, 5], // covers the whole window alone
        [1, 2, 5, 6],
        [1, 3, 6, 9],
      ]),
    };
    const chapters = computeChapters(1, 1, 1, 3, { getPage: (p) => pages[p] ?? [] });
    // 1:1 fills its window alone; 1:2's window (5–7) ends closest at line 6.
    expect(briefly(chapters)).toEqual(['1:1', '1:2', '1:3']);
  });

  it('hard-cuts at the page end, allowing a short final chapter on the page', () => {
    const pages: Record<number, AyahBounds[]> = {
      1: page([
        [1, 1, 13, 14],
        [1, 2, 14, 15], // ends on page 1 → short chapter cut by the page end
      ]),
      2: page([
        [1, 3, 1, 2],
        [1, 4, 2, 3],
        [1, 5, 3, 6],
      ]),
    };
    const chapters = computeChapters(1, 1, 1, 3, { getPage: (p) => pages[p] ?? [] });
    // Page 1: window 13–15 → both ayahs (end 15 exact). Page 2 restarts at L1.
    expect(briefly(chapters)).toEqual(['1:1,1:2', '1:3,1:4', '1:5']);
  });

  it('an ayah spanning the page break belongs to the next page’s chapter', () => {
    const pages: Record<number, AyahBounds[]> = {
      1: page([
        [1, 1, 13, 14],
        [1, 2, 15, 15], // continues on page 2
      ]),
      2: page([
        [1, 2, 1, 1], // continuation — ayah ENDS here, so it belongs to page 2
        [1, 3, 1, 3],
      ]),
    };
    const chapters = computeChapters(1, 1, 1, 2, { getPage: (p) => pages[p] ?? [] });
    const withPages = chapters.map((c) => c.map((e) => `${e.ayah.ayah}@p${e.page}`).join(','));
    expect(withPages).toEqual(['1@p1', '2@p2,3@p2']);
  });

  it('hard-cuts when the surah changes and stops at stopSura', () => {
    const pages: Record<number, AyahBounds[]> = {
      1: page([
        [111, 1, 1, 2],
        [111, 2, 2, 2], // surah 111 ends here (short surah, < window)
        [112, 1, 3, 3],
        [112, 2, 3, 4],
      ]),
    };
    const getPage = (p: number) => pages[p] ?? [];

    // Without stopSura: surah change cuts the chapter.
    expect(briefly(computeChapters(1, 111, 1, 3, { getPage }))).toEqual([
      '111:1,111:2',
      '112:1,112:2',
    ]);
    // Surah lesson: stops at the surah's end → a single chapter.
    expect(briefly(computeChapters(1, 111, 1, 3, { getPage, stopSura: 111 }))).toEqual([
      '111:1,111:2',
    ]);
  });
});

describe('computeChapters (real bundled data)', () => {
  it('Yā-Sīn (starts line 6): chapter 1 = 36:1–6 (lines 6–8), chapter 2 = 36:7–8', () => {
    const chapters = computeChapters(440, 36, 1, 2, { stopSura: 36 });
    expect(briefly(chapters)).toEqual(['36:1,36:2,36:3,36:4,36:5,36:6', '36:7,36:8']);
  });

  it('page 50 (Āli ʿImrān, starts line 3): 1–3 / 4 / 5–6 / 7', () => {
    const chapters = computeChapters(50, 3, 1, 4);
    expect(briefly(chapters)).toEqual(['3:1,3:2,3:3', '3:4', '3:5,3:6', '3:7']);
  });

  it('Al-Ikhlāṣ: shorter than a window → one chapter, whole surah', () => {
    const chapters = computeChapters(604, 112, 1, 2, { stopSura: 112 });
    expect(chapters).toHaveLength(1);
    expect(briefly(chapters)).toEqual(['112:1,112:2,112:3,112:4']);
  });
});

describe('computeChapters (juz-end bound)', () => {
  it('stopBeforeKey ends the walk at the last ayah before that key', () => {
    const pages: Record<number, AyahBounds[]> = {
      1: page([
        [1, 1, 1, 2],
        [1, 2, 2, 3],
        [2, 1, 3, 4], // next "juz" starts here
        [2, 2, 4, 5],
      ]),
    };
    const getPage = (p: number) => pages[p] ?? [];
    expect(briefly(computeChapters(1, 1, 1, 99, { getPage, stopBeforeKey: '2:1' }))).toEqual([
      '1:1,1:2',
    ]);
    // Without the bound the walk continues past that ayah.
    expect(computeChapters(1, 1, 1, 99, { getPage }).flat().length).toBeGreaterThan(2);
  });

  it('a bounded juz lesson contains exactly juzAyahTotal ayahs (real data)', () => {
    // Walking from a juz's start to the next juz's start must yield exactly the
    // juz's ayah count. Juz 30 (no next) runs to the end of the mushaf.
    for (const juz of [1, 15, 30]) {
      const startPage = JUZ_ITEMS.find((j) => j.number === juz)!.page;
      const first = pageAyahs(startPage)[0]!;
      const chapters = computeChapters(startPage, first.sura, first.ayah, Number.MAX_SAFE_INTEGER, {
        stopBeforeKey: nextJuzStartKey(juz),
      });
      expect(chapters.flat().length).toBe(juzAyahTotal(juz));
    }
  });
});
