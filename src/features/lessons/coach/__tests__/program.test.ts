import { describe, expect, it } from '@jest/globals';

import {
  chapterCompletionStages,
  chapterJoinStages,
  type ChapterMeta,
  stagesFor,
} from '../program';
import { slideContent } from '../slides';

const brief = (position: number, chapterStart: number) =>
  stagesFor(position, chapterStart).map(
    (s) => `${s.kind} ${s.from}-${s.to}${s.reps ? `x${s.reps}` : ''}`,
  );

describe('stagesFor (chapter 1)', () => {
  it('ayah 1: just listen and recite it', () => {
    expect(brief(1, 1)).toEqual(['listen 1-1x7', 'read 1-1']);
  });

  it('ayah 2: one join, duplicates skipped', () => {
    expect(brief(2, 1)).toEqual(['listen 2-2x7', 'read 2-2', 'listen 1-2x5', 'read 1-2']);
  });

  it('ayah 7: pair, halfway (4–7) heard ×3 + recited, full (1–7) heard ×3 + recited', () => {
    expect(brief(7, 1)).toEqual([
      'listen 7-7x7',
      'read 7-7',
      'listen 6-7x5',
      'read 6-7',
      'listen 4-7x3',
      'read 4-7',
      'listen 1-7x3',
      'read 1-7',
    ]);
  });
});

describe('stagesFor (later chapters)', () => {
  it('first ayah of chapter 2 (pos 8): only the bridge to the previous chapter', () => {
    expect(brief(8, 8)).toEqual(['listen 8-8x7', 'read 8-8', 'listen 7-8x5', 'read 7-8']);
  });

  it('second ayah of chapter 2 (pos 9, start 8): halfway/full anchor at the chapter start', () => {
    // rel = 2 → halfway = 8; both collapse into the pair join (duplicates skipped).
    expect(brief(9, 8)).toEqual(['listen 9-9x7', 'read 9-9', 'listen 8-9x5', 'read 8-9']);
  });

  it('pos 14 in a chapter starting at 8: halfway = 11 (chapter-relative)', () => {
    // rel = 7 → halfway = 8 + floor((1+7)/2) − 1 = 11; full = 8–14. Never below 8.
    expect(brief(14, 8)).toEqual([
      'listen 14-14x7',
      'read 14-14',
      'listen 13-14x5',
      'read 13-14',
      'listen 11-14x3',
      'read 11-14',
      'listen 8-14x3',
      'read 8-14',
    ]);
  });
});

describe('stagesFor (segmented ayahs)', () => {
  const segBrief = (position: number, chapterStart: number, count: number) =>
    stagesFor(position, chapterStart, undefined, count).map((s) => {
      const seg = s.segment
        ? `S${s.segment.from}${s.segment.to !== s.segment.from ? '-' + s.segment.to : ''}`
        : 'ayah';
      return `${s.kind} ${seg}${s.reps ? `x${s.reps}` : ''}`;
    });

  it('2 segments: learn, learn, pair merge — no redundant full-ayah merge', () => {
    expect(segBrief(1, 1, 2)).toEqual([
      'listen S1x7',
      'read S1',
      'listen S2x7',
      'read S2',
      'listen S1-2x5',
      'read S1-2',
    ]);
  });

  it('3 segments: adjacent merges only, then the whole ayah ×otherJoins', () => {
    expect(segBrief(1, 1, 3)).toEqual([
      'listen S1x7',
      'read S1',
      'listen S2x7',
      'read S2',
      'listen S1-2x5',
      'read S1-2',
      'listen S3x7',
      'read S3',
      'listen S2-3x5',
      'read S2-3',
      'listen ayahx3',
      'read ayah',
    ]);
  });

  it('7 segments (Āyat al-Kursī shape): 28 stages, never leaving the ayah', () => {
    const stages = stagesFor(1, 1, undefined, 7);
    expect(stages).toHaveLength(28);
    // All but the final whole-ayah pair are segment stages of this ayah.
    expect(stages.slice(0, 26).every((s) => s.segment && s.from === 1 && s.to === 1)).toBe(true);
    expect(stages[26]).toMatchObject({ kind: 'listen', from: 1, to: 1, reps: 3 });
    expect(stages[26]!.segment).toBeUndefined();
  });

  it('cross-ayah joins still follow after the segment walk', () => {
    const stages = stagesFor(9, 8, undefined, 3);
    const tail = stages.slice(12).map((s) => `${s.kind} ${s.from}-${s.to}`);
    expect(tail).toEqual(['listen 8-9', 'read 8-9']);
  });

  it('segment reps come from the right sliders', () => {
    const reps = { listen: 7, pairJoin: 4, otherJoins: 2 };
    const stages = stagesFor(1, 1, reps, 3);
    expect(stages[0]).toMatchObject({ reps: 7 }); // learn S1
    expect(stages[4]).toMatchObject({ reps: 4 }); // merge S1-2
    expect(stages[10]).toMatchObject({ reps: 2 }); // whole ayah
  });
});

describe('stagesFor (custom rep settings)', () => {
  it('applies each slider value to its stage kind', () => {
    const reps = { listen: 7, pairJoin: 4, otherJoins: 2 };
    const stages = stagesFor(7, 1, reps).map(
      (s) => `${s.kind} ${s.from}-${s.to}${s.reps ? `x${s.reps}` : ''}`,
    );
    expect(stages).toEqual([
      'listen 7-7x7',
      'read 7-7',
      'listen 6-7x4',
      'read 6-7',
      'listen 4-7x2',
      'read 4-7',
      'listen 1-7x2',
      'read 1-7',
    ]);
  });

  it('chapter joins use the other-merges setting', () => {
    expect(chapterJoinStages(1, 15, 6)[0]).toMatchObject({ kind: 'listen', reps: 6 });
  });
});

describe('chapterJoinStages', () => {
  it('joins the whole span: hear ×3 then recite', () => {
    expect(chapterJoinStages(1, 15)).toEqual([
      { kind: 'listen', from: 1, to: 15, reps: 3 },
      { kind: 'read', from: 1, to: 15 },
    ]);
  });
});

describe('chapterCompletionStages', () => {
  // Four chapters on page 1, then two on page 2.
  const meta: ChapterMeta[] = [
    { startPos: 1, endPos: 3, page: 1 },
    { startPos: 4, endPos: 6, page: 1 },
    { startPos: 7, endPos: 9, page: 1 },
    { startPos: 10, endPos: 12, page: 1 },
    { startPos: 13, endPos: 15, page: 2 },
    { startPos: 16, endPos: 18, page: 2 },
  ];

  const joins = (idx: number) =>
    chapterCompletionStages(idx, meta)
      .filter((s) => s.kind === 'read')
      .map((s) => `${s.from}-${s.to}`);

  it('the very first chapter joins nothing', () => {
    expect(chapterCompletionStages(0, meta)).toEqual([]);
  });

  it('after CH2: one join back to CH1', () => {
    expect(joins(1)).toEqual(['1-6']);
  });

  it('after CH3: 2–3 then 1–3', () => {
    expect(joins(2)).toEqual(['4-9', '1-9']);
  });

  it('after CH4: 3–4, 2–4, 1–4', () => {
    expect(joins(3)).toEqual(['7-12', '4-12', '1-12']);
  });

  it('first chapter of page 2: a single bridge with page 1’s last chapter', () => {
    expect(joins(4)).toEqual(['10-15']);
  });

  it('second chapter of page 2: ladder anchors at page 2’s first chapter only', () => {
    expect(joins(5)).toEqual(['13-18']);
  });

  it('every join is heard ×3 before it is recited', () => {
    const stages = chapterCompletionStages(3, meta);
    for (let i = 0; i < stages.length; i += 2) {
      expect(stages[i]).toMatchObject({ kind: 'listen', reps: 3 });
      expect(stages[i + 1]).toMatchObject({ kind: 'read' });
      expect(stages[i]!.from).toBe(stages[i + 1]!.from);
      expect(stages[i]!.to).toBe(stages[i + 1]!.to);
    }
  });
});

describe('slideContent', () => {
  it('listen copy reflects the stage reps', () => {
    expect(
      slideContent({ kind: 'listen', from: 1, to: 7, reps: 3 }, '36:1–7').instruction,
    ).toContain('3 times');
    expect(slideContent({ kind: 'listen', from: 7, to: 7, reps: 5 }, '36:7').instruction).toContain(
      '5 times',
    );
  });
});
