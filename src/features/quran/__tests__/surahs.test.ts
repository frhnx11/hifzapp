import { describe, expect, it } from '@jest/globals';

import { SURAH_ITEMS } from '../surahs';

describe('SURAH_ITEMS', () => {
  it('contains all 114 surahs in order with unique, non-empty names', () => {
    expect(SURAH_ITEMS).toHaveLength(114);
    SURAH_ITEMS.forEach((s, i) => {
      expect(s.number).toBe(i + 1);
      expect(s.name.length).toBeGreaterThan(0);
    });
    expect(new Set(SURAH_ITEMS.map((s) => s.name)).size).toBe(114);
  });

  it('derives correct Madani start pages for known surahs', () => {
    const page = (n: number) => SURAH_ITEMS[n - 1]!.startPage;
    expect(page(1)).toBe(1); // Al-Fātiḥah
    expect(page(2)).toBe(2); // Al-Baqarah
    expect(page(18)).toBe(293); // Al-Kahf
    expect(page(36)).toBe(440); // Yā-Sīn
    expect(page(67)).toBe(562); // Al-Mulk
    expect(page(114)).toBe(604); // An-Nās
  });

  it('has monotonically non-decreasing start pages within the valid range', () => {
    let previous = 1;
    for (const s of SURAH_ITEMS) {
      expect(s.startPage).toBeGreaterThanOrEqual(previous);
      expect(s.startPage).toBeLessThanOrEqual(604);
      previous = s.startPage;
    }
  });
});
