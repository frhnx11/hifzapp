import { TOTAL_PAGES } from './constants';
import rawAyahBounds from './data/ayah-bounds.json';

/** A single highlight rectangle in the 1260-px reference space. */
export type LineBox = { x: number; y: number; w: number; h: number };

/** Boxes for one waqf-based segment of an ayah on this page (may be empty on
 * pages the segment doesn't touch). */
export type SegmentBounds = { lines: LineBox[] };

/** One ayah's presence on a page: the boxes for each line it spans there, plus
 * the mushaf line numbers (1–15) it starts and ends on for that page. Ayahs
 * with waqf-based inner divisions also carry per-segment boxes. */
export type AyahBounds = {
  sura: number;
  ayah: number;
  startLine: number;
  endLine: number;
  lines: LineBox[];
  /** Present only for multi-segment ayahs; index = segment − 1. */
  segments?: SegmentBounds[];
};

type AyahBoundsData = {
  imageWidth: number;
  imageHeight: number;
  pages: Record<string, AyahBounds[]>;
};

// Cast away the giant inferred JSON literal type; the shape is enforced above.
const data = rawAyahBounds as unknown as AyahBoundsData;

/** Reference page dimensions the ayah boxes are expressed in. */
export const REFERENCE_WIDTH = data.imageWidth;
export const REFERENCE_HEIGHT = data.imageHeight;

/** Ayahs (with their per-line boxes) present on a given mushaf page. */
export function pageAyahs(page: number): AyahBounds[] {
  return data.pages[String(page)] ?? [];
}

/** Number of waqf-based segments an ayah divides into (1 = undivided). */
export function segmentCount(entry: AyahBounds): number {
  return entry.segments?.length ?? 1;
}

/**
 * The next ayah after `(sura, ayah)` on `page`, in mushaf reading order. Walks
 * the ordered per-page lists — so it rolls onto the next page automatically and
 * needs no separate ayah-count metadata. Returns null at the end of the mushaf.
 */
export function nextAyah(
  page: number,
  sura: number,
  ayah: number,
): { page: number; ayah: AyahBounds } | null {
  const list = pageAyahs(page);
  const index = list.findIndex((a) => a.sura === sura && a.ayah === ayah);
  if (index >= 0 && index < list.length - 1) {
    return { page, ayah: list[index + 1]! };
  }
  for (let p = page + 1; p <= TOTAL_PAGES; p++) {
    const first = pageAyahs(p).find((a) => !(a.sura === sura && a.ayah === ayah));
    if (first) return { page: p, ayah: first };
  }
  return null;
}
