/** The 15-line Madani mushaf is 604 pages. */
export const TOTAL_PAGES = 604;

/**
 * King Fahd Complex 15-line Madani page images (Hafs), served page-by-page over
 * the free jsDelivr CDN. Pages are zero-padded 3 digits: 001.png … 604.png.
 *
 * Centralized here so the source (CDN, resolution, or bundled offline assets)
 * can change in exactly one place.
 */
const PAGE_IMAGE_BASE = 'https://cdn.jsdelivr.net/gh/GovarJabbar/Quran-PNG@master';

/** Clamp a page number into the valid 1–604 range. */
export function clampPage(page: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(Math.trunc(page), 1), TOTAL_PAGES);
}

/** Remote URL for a given mushaf page (1–604). */
export function pageImageUrl(page: number): string {
  return `${PAGE_IMAGE_BASE}/${String(clampPage(page)).padStart(3, '0')}.png`;
}
