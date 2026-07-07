import { describe, expect, it } from '@jest/globals';

import { juzAyahTotal, lessonAyahTotal, surahAyahTotal } from '../lesson-totals';

describe('surahAyahTotal (real bundled data)', () => {
  it('matches known surah lengths', () => {
    expect(surahAyahTotal(1)).toBe(7); // Al-Fātiḥah
    expect(surahAyahTotal(2)).toBe(286); // Al-Baqarah
    expect(surahAyahTotal(18)).toBe(110); // Al-Kahf
    expect(surahAyahTotal(36)).toBe(83); // Yā-Sīn
    expect(surahAyahTotal(112)).toBe(4); // Al-Ikhlāṣ
    expect(surahAyahTotal(114)).toBe(6); // An-Nās
  });

  it('covers all 114 surahs summing to 6236 ayahs', () => {
    let sum = 0;
    for (let s = 1; s <= 114; s++) {
      const total = surahAyahTotal(s);
      expect(total).toBeGreaterThan(0);
      sum += total;
    }
    expect(sum).toBe(6236);
  });
});

describe('juzAyahTotal (real bundled data)', () => {
  it('matches known juz lengths', () => {
    expect(juzAyahTotal(1)).toBe(148); // Fātiḥah 7 + Baqarah 1–141
    expect(juzAyahTotal(30)).toBe(564); // ʿAmma
  });

  it('all 30 juz together cover the whole mushaf', () => {
    let sum = 0;
    for (let j = 1; j <= 30; j++) sum += juzAyahTotal(j);
    expect(sum).toBe(6236);
  });
});

describe('lessonAyahTotal', () => {
  it('picks by lesson type', () => {
    expect(lessonAyahTotal({ type: 'surah', number: 36 })).toBe(83);
    expect(lessonAyahTotal({ type: 'juz', number: 30 })).toBe(564);
  });
});
