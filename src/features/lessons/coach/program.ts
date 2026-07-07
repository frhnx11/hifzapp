/**
 * The per-ayah memorization program. Positions are 1-based indices into the
 * lesson's ayah sequence; `chapterStart` is the position of the current
 * chapter's first ayah. For the ayah at position P:
 *
 *   - Always: listen P ×5 → recite P.
 *   - First ayah of a later chapter (P === chapterStart > 1): merge with the
 *     LAST ayah of the previous chapter — listen (P−1, P) ×5 → recite — and
 *     nothing more (finished chapters are left alone).
 *   - Otherwise (within the chapter): merge with the previous ayah ×5, then
 *     listen ×3 + recite from halfway back TO THE CHAPTER START, then listen ×3
 *     + recite from the chapter start. Stages whose kind+range already appeared
 *     for this ayah are skipped (early ayahs collapse naturally).
 *
 * After a chapter group is complete, `chapterJoinStages` joins whole chapters
 * (hear ×3 → recite).
 */

import { DEFAULT_REPS, type RepSettings } from '@/services/lessons-db';

export type Stage = {
  kind: 'listen' | 'read';
  /** Range start/end, 1-based positions within the lesson. */
  from: number;
  to: number;
  /** Listens per rep-drill (listen stages only). */
  reps?: number;
  /** Present on within-ayah segment stages (`from === to` is the ayah):
   * 1-based segment indices and the ayah's segment count. */
  segment?: { from: number; to: number; count: number };
};

export { DEFAULT_REPS, type RepSettings };

/**
 * The within-ayah walk for a multi-segment ayah (never leaves the ayah):
 * learn S1 → learn S2 → merge S1+S2 → learn S3 → merge S2+S3 → … → hear +
 * recite the FULL ayah (skipped for 2 segments — the pair merge IS the ayah).
 */
function segmentWalk(position: number, reps: RepSettings, count: number): Stage[] {
  const stages: Stage[] = [];
  const seg = (from: number, to: number) => ({
    from: position,
    to: position,
    segment: { from, to, count },
  });
  for (let k = 1; k <= count; k++) {
    stages.push({ kind: 'listen', ...seg(k, k), reps: reps.listen });
    stages.push({ kind: 'read', ...seg(k, k) });
    if (k > 1) {
      stages.push({ kind: 'listen', ...seg(k - 1, k), reps: reps.pairJoin });
      stages.push({ kind: 'read', ...seg(k - 1, k) });
    }
  }
  if (count > 2) {
    // The whole ayah, as one — emitted WITHOUT a segment marker so it plays
    // and highlights like any whole-ayah stage.
    stages.push({ kind: 'listen', from: position, to: position, reps: reps.otherJoins });
    stages.push({ kind: 'read', from: position, to: position });
  }
  return stages;
}

/** The stages performed for the ayah at `position`, within its chapter. */
export function stagesFor(
  position: number,
  chapterStart: number,
  reps: RepSettings = DEFAULT_REPS,
  segmentCount = 1,
): Stage[] {
  const stages: Stage[] =
    segmentCount > 1
      ? segmentWalk(position, reps, segmentCount)
      : [
          { kind: 'listen', from: position, to: position, reps: reps.listen },
          { kind: 'read', from: position, to: position },
        ];

  if (position === chapterStart) {
    // First ayah of a later chapter: bridge to the previous chapter's last
    // ayah, but never drill back into the finished chapter beyond that.
    if (position > 1) {
      stages.push({ kind: 'listen', from: position - 1, to: position, reps: reps.pairJoin });
      stages.push({ kind: 'read', from: position - 1, to: position });
    }
    return stages;
  }

  const push = (stage: Stage) => {
    const duplicate = stages.some(
      (s) => !s.segment && s.kind === stage.kind && s.from === stage.from && s.to === stage.to,
    );
    if (!duplicate) stages.push(stage);
  };

  // Join with the previous ayah: hear it, then recite it.
  push({ kind: 'listen', from: position - 1, to: position, reps: reps.pairJoin });
  push({ kind: 'read', from: position - 1, to: position });

  // Join from halfway back to the chapter start: hear it, then recite it.
  const rel = position - chapterStart + 1;
  const halfway = chapterStart + Math.floor((1 + rel) / 2) - 1;
  push({ kind: 'listen', from: halfway, to: position, reps: reps.otherJoins });
  push({ kind: 'read', from: halfway, to: position });

  // Join from the chapter start: hear it, then recite it.
  push({ kind: 'listen', from: chapterStart, to: position, reps: reps.otherJoins });
  push({ kind: 'read', from: chapterStart, to: position });

  return stages;
}

/** Joining finished chapters ("the entire thing together"): hear ×N, recite. */
export function chapterJoinStages(
  from: number,
  to: number,
  listenReps: number = DEFAULT_REPS.otherJoins,
): Stage[] {
  return [
    { kind: 'listen', from, to, reps: listenReps },
    { kind: 'read', from, to },
  ];
}

/** A chapter's position span and the mushaf page it lives on. */
export type ChapterMeta = { startPos: number; endPos: number; page: number };

/**
 * The join stages performed right after chapter `chapterIdx` is finished:
 *
 *   - Within a page: a ladder reaching back one chapter at a time — (K−1..K),
 *     (K−2..K), … down to the page's FIRST chapter, so the page-so-far is
 *     always fully merged.
 *   - First chapter of a NEW page: a single bridge merge with the previous
 *     page's last chapter — after that, the previous page is left alone.
 *   - The very first chapter: nothing to join.
 */
export function chapterCompletionStages(
  chapterIdx: number,
  meta: ChapterMeta[],
  reps: RepSettings = DEFAULT_REPS,
): Stage[] {
  const chapter = meta[chapterIdx];
  if (!chapter || chapterIdx === 0) return [];

  const firstOnPage = meta.findIndex((m) => m.page === chapter.page);
  if (firstOnPage === chapterIdx) {
    // New page: one bridge with the previous page's last chapter.
    return chapterJoinStages(meta[chapterIdx - 1]!.startPos, chapter.endPos, reps.otherJoins);
  }

  const stages: Stage[] = [];
  for (let j = chapterIdx - 1; j >= firstOnPage; j--) {
    stages.push(...chapterJoinStages(meta[j]!.startPos, chapter.endPos, reps.otherJoins));
  }
  return stages;
}
