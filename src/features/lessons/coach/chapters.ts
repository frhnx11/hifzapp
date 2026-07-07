/**
 * Line-based lesson "chapters", v2 rules (confirmed with the user):
 *
 *   1. A chapter covers a 3-LINE WINDOW counted from its own first content
 *      line — it ends at the ayah whose end line is closest to
 *      `startLine + 2`, before or after (ties → the earlier ayah).
 *   2. Chapters NEVER cross a page: the last chapter on a page may be short.
 *      An ayah spanning the page break belongs to the NEXT page's chapter
 *      (a chapter owns the ayahs that END on its page), so a long ayah running
 *      off the page never creates a sliver chapter.
 *   3. Chapters NEVER cross a surah. Surah lessons stop at the surah's end
 *      (`stopSura`) — a short surah may yield a single chapter.
 */

import { type AyahBounds, pageAyahs } from '@/features/reader/ayah-data';
import { TOTAL_PAGES } from '@/features/reader/constants';

export type ChapterAyah = { page: number; ayah: AyahBounds };

/** Lines in the chapter window: startLine .. startLine + (WINDOW_LINES − 1). */
const WINDOW_LINES = 3;

type WalkedAyah = {
  /** The page the ayah ENDS on — the page whose chapter owns it. */
  page: number;
  /** The ayah's entry on that page (drives highlight/audio + line positions). */
  entry: AyahBounds;
};

/** Walk ayahs in reading order from the start; a page-spanning ayah is yielded
 * once, carrying its entry on the page where it ends. */
function* walkAyahs(
  startPage: number,
  startSura: number,
  startAyah: number,
  getPage: typeof pageAyahs,
): Generator<WalkedAyah> {
  let started = false;
  let pending: WalkedAyah | null = null;
  for (let page = startPage; page <= TOTAL_PAGES; page++) {
    for (const entry of getPage(page)) {
      if (!started) {
        if (entry.sura === startSura && entry.ayah === startAyah) started = true;
        else continue;
      }
      if (pending && pending.entry.sura === entry.sura && pending.entry.ayah === entry.ayah) {
        pending = { page, entry }; // continuation — the ayah now ends on this page
        continue;
      }
      if (pending) yield pending;
      pending = { page, entry };
    }
  }
  if (pending) yield pending;
}

export type ComputeChaptersOptions = {
  /** Stop walking when leaving this surah (surah lessons). */
  stopSura?: number | undefined;
  /** Stop *before* this ayah, as a `"sura:ayah"` key (juz lessons pass the next
   * juz's first ayah so the walk ends at this juz's last ayah). */
  stopBeforeKey?: string | undefined;
  getPage?: typeof pageAyahs;
};

/**
 * Compute the first `chapterCount` chapters of a lesson starting at the given
 * ayah. May return fewer chapters if the material (surah/mushaf) ends first.
 */
export function computeChapters(
  startPage: number,
  startSura: number,
  startAyah: number,
  chapterCount: number,
  { stopSura, stopBeforeKey, getPage = pageAyahs }: ComputeChaptersOptions = {},
): ChapterAyah[][] {
  const chapters: ChapterAyah[][] = [];
  let current: WalkedAyah[] = [];
  let boundaryLine = 0;

  const close = () => {
    if (current.length > 0) {
      chapters.push(current.map(({ page, entry }) => ({ page, ayah: entry })));
      current = [];
    }
  };

  /** Begin a chapter at `w`; returns immediately-closed if `w` alone fills it. */
  const open = (w: WalkedAyah) => {
    current = [w];
    boundaryLine = w.entry.startLine + (WINDOW_LINES - 1);
    if (w.entry.endLine >= boundaryLine) close(); // a single long ayah is its own chapter
  };

  for (const w of walkAyahs(startPage, startSura, startAyah, getPage)) {
    if (stopSura !== undefined && w.entry.sura !== stopSura) break;
    if (stopBeforeKey !== undefined && `${w.entry.sura}:${w.entry.ayah}` === stopBeforeKey) break;
    if (chapters.length >= chapterCount) return chapters;

    if (current.length === 0) {
      open(w);
      continue;
    }

    const head = current[0]!;
    if (w.page !== head.page || w.entry.sura !== head.entry.sura) {
      // Hard cut: new page or new surah starts a new chapter.
      close();
      if (chapters.length >= chapterCount) return chapters;
      open(w);
      continue;
    }

    current.push(w);
    if (w.entry.endLine >= boundaryLine) {
      // Close at this ayah or the previous one — whichever end is closer to
      // the window boundary (tie → the earlier ayah).
      const prevEnd = current[current.length - 2]!.entry.endLine;
      const endsAtPrevious = boundaryLine - prevEnd <= w.entry.endLine - boundaryLine;
      if (endsAtPrevious) {
        current.pop();
        close();
        if (chapters.length >= chapterCount) return chapters;
        open(w);
      } else {
        close();
      }
    }
  }

  close();
  return chapters.slice(0, chapterCount);
}
