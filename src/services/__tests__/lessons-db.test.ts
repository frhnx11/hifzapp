import { describe, expect, it } from '@jest/globals';

import {
  createLesson,
  getDailyAyahCounts,
  getLesson,
  getRepSettings,
  listLessons,
  resetAllData,
  setRepSetting,
  updateLessonProgress,
} from '@/services/lessons-db';

describe('lesson progress persistence', () => {
  it('new lessons start at position 1, stage 0', () => {
    const lesson = createLesson({
      type: 'surah',
      number: 18,
      title: 'Surah Al-Kahf',
      startPage: 293,
    });
    expect(lesson.progressPosition).toBe(1);
    expect(lesson.progressStage).toBe(0);
  });

  it('saves and returns the updated place', () => {
    const lesson = createLesson({
      type: 'surah',
      number: 67,
      title: 'Surah Al-Mulk',
      startPage: 562,
    });
    updateLessonProgress(lesson.id, 5, 3);

    const reloaded = getLesson(lesson.id);
    expect(reloaded?.progressPosition).toBe(5);
    expect(reloaded?.progressStage).toBe(3);
  });
});

describe('daily ayah counts (Tracker)', () => {
  it('creating a lesson counts its first ayah; progress raises the day total', () => {
    const lesson = createLesson(
      { type: 'surah', number: 36, title: 'Surah Yā-Sīn', startPage: 440 },
      '2030-01-05',
    );
    expect(getDailyAyahCounts(2030, 1).get('2030-01-05')).toBe(1);

    updateLessonProgress(lesson.id, 12, 0, '2030-01-05');
    expect(getDailyAyahCounts(2030, 1).get('2030-01-05')).toBe(12);
  });

  it('moving backwards never lowers the day total', () => {
    const lesson = createLesson(
      { type: 'surah', number: 2, title: 'Surah Al-Baqarah', startPage: 2 },
      '2030-02-01',
    );
    updateLessonProgress(lesson.id, 8, 0, '2030-02-01');
    updateLessonProgress(lesson.id, 3, 0, '2030-02-01');
    expect(getDailyAyahCounts(2030, 2).get('2030-02-01')).toBe(8);
  });

  it('a new day counts only that day’s advance and sums across lessons', () => {
    const a = createLesson(
      { type: 'surah', number: 71, title: 'Surah Nūḥ', startPage: 570 },
      '2030-03-01',
    );
    updateLessonProgress(a.id, 10, 0, '2030-03-01'); // day 1: 10
    updateLessonProgress(a.id, 17, 0, '2030-03-02'); // day 2: 17 − 10 = 7

    const b = createLesson(
      { type: 'juz', number: 29, title: 'Juz 29 · Tabārak', startPage: 562 },
      '2030-03-02',
    );
    updateLessonProgress(b.id, 5, 0, '2030-03-02'); // day 2: +5

    const march = getDailyAyahCounts(2030, 3);
    expect(march.get('2030-03-01')).toBe(10);
    expect(march.get('2030-03-02')).toBe(12);
    // Month filtering: nothing leaks into February.
    expect(getDailyAyahCounts(2030, 2).get('2030-03-01')).toBeUndefined();
  });
});

describe('rep settings', () => {
  it('defaults to 7/5/3', () => {
    expect(getRepSettings()).toEqual({ listen: 7, pairJoin: 5, otherJoins: 3 });
  });

  it('persists changes and clamps to 1–10', () => {
    setRepSetting('listen', 7);
    setRepSetting('pairJoin', 0);
    setRepSetting('otherJoins', 99);
    expect(getRepSettings()).toEqual({ listen: 7, pairJoin: 1, otherJoins: 10 });
  });
});

// Runs last on purpose: it wipes the shared in-memory database.
describe('resetAllData', () => {
  it('erases lessons, tracker history, and restores default settings', () => {
    createLesson(
      { type: 'surah', number: 112, title: 'Surah Al-Ikhlāṣ', startPage: 604 },
      '2031-01-01',
    );
    setRepSetting('listen', 3);
    expect(listLessons().length).toBeGreaterThan(0);
    expect(getDailyAyahCounts(2031, 1).size).toBeGreaterThan(0);

    resetAllData();

    expect(listLessons()).toEqual([]);
    expect(getDailyAyahCounts(2031, 1).size).toBe(0);
    expect(getRepSettings()).toEqual({ listen: 7, pairJoin: 5, otherJoins: 3 });
  });
});
