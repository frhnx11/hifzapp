// Preprocess Qur'an data into the app's bundled JSON files:
//
//   1. Per-page, per-ayah line boxes for the mushaf highlight overlay, plus —
//      for ayahs with waqf-based inner divisions — per-SEGMENT line boxes.
//   2. Per-segment audio windows [startMs, endMs] within each ayah's MP3.
//
// Inputs (all free):
//   - ayahinfo_1260.db — word-level glyph boxes, King Fahd 15-line Madani:
//     https://android.quran.com/data/databases/ayahinfo/ayahinfo_1260.zip
//   - quran-uthmani.json — waqf-marked Uthmani text (alquran.cloud):
//     http://api.alquran.cloud/v1/quran/quran-uthmani
//   - alafasy-segments.json — word timestamps per ayah (quran.com v4
//     recitations/7 with fields=segments), matching verses.quran.com MP3s.
//
// Segmentation rule (confirmed with the user): split at ALL waqf marks, but a
// segment only ends at a waqf once it has ≥ MIN_SEGMENT_WORDS words; a sub-
// threshold tail folds into the previous segment. 1-segment ayahs emit nothing.
//
// Usage:
//   node --experimental-sqlite scripts/generate-ayah-bounds.mjs \
//     <ayahinfo.db> <quran-uthmani.json> <alafasy-segments.json> \
//     <out-ayah-bounds.json> <out-segment-audio.json>

import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const REFERENCE_WIDTH = 1260;
const REFERENCE_HEIGHT = 2038; // width_1260 madani page height
const TOTAL_PAGES = 604;
const MIN_SEGMENT_WORDS = 5;

/** Waqf/pause marks (U+06D6–U+06DC) plus ornamental tokens that appear as
 * standalone glyphs in the mushaf: sajdah ۩ and rub-el-hizb ۞. */
const NON_WORD_TOKEN = /^[ۖ-ۜ۞۩]+$/;
const WAQF_MARK = /[ۖ-ۜ]/;

const [dbPath, textPath, audioPath, outBoundsPath, outAudioPath] = process.argv.slice(2);
if (!dbPath || !textPath || !audioPath || !outBoundsPath || !outAudioPath) {
  console.error(
    'Usage: generate-ayah-bounds.mjs <db> <uthmani.json> <segments.json> <out-bounds> <out-audio>',
  );
  process.exit(1);
}

// ---- Load inputs -------------------------------------------------------------

const db = new DatabaseSync(dbPath, { readOnly: true });
const uthmani = JSON.parse(readFileSync(textPath, 'utf8'));
const wordTimings = JSON.parse(readFileSync(audioPath, 'utf8'));

/** text per ayah: textByKey['2:255'] */
const textByKey = new Map();
for (const surah of uthmani.data.surahs) {
  for (const ayah of surah.ayahs) {
    textByKey.set(`${surah.number}:${ayah.numberInSurah}`, ayah.text);
  }
}

// ---- Tokenize + segment every ayah -------------------------------------------

/**
 * For one ayah: token list (word / non-word), the glyph position of each real
 * word (1-based; non-word tokens and the trailing ayah marker consume glyph
 * positions too), and the word-range segments per the ≥5-words waqf rule.
 */
function analyzeAyah(text, sura, ayah) {
  let tokens = text.split(/\s+/).filter(Boolean);
  // alquran.cloud prepends the basmala to each surah's first ayah, but the
  // mushaf renders it as a header (not ayah glyphs) — except in 1:1 where it
  // IS the ayah, and 9:1 which has none.
  if (ayah === 1 && sura !== 1 && sura !== 9) {
    tokens = tokens.slice(4);
  }
  /** Glyph position (1-based) of each real word, in order. */
  const wordGlyphPos = [];
  /** Word count at each waqf boundary (i.e. words before the mark). */
  const waqfAfterWord = [];
  tokens.forEach((token, i) => {
    if (NON_WORD_TOKEN.test(token)) {
      if (WAQF_MARK.test(token) && wordGlyphPos.length > 0) {
        waqfAfterWord.push(wordGlyphPos.length);
      }
    } else {
      wordGlyphPos.push(i + 1);
    }
  });

  const wordCount = wordGlyphPos.length;
  // Segments as inclusive word ranges [from, to] (1-based).
  const segments = [];
  let start = 1;
  let lastQualified = 0;
  for (const boundary of waqfAfterWord) {
    if (boundary - start + 1 >= MIN_SEGMENT_WORDS) {
      segments.push([start, boundary]);
      start = boundary + 1;
      lastQualified = boundary;
    }
  }
  // Tail: remaining words fold into the previous segment (or stand alone).
  if (start <= wordCount) {
    if (segments.length > 0 && wordCount - start + 1 < MIN_SEGMENT_WORDS) {
      segments[segments.length - 1][1] = wordCount;
    } else {
      segments.push([start, wordCount]);
    }
  } else if (lastQualified === wordCount && segments.length === 0 && wordCount > 0) {
    segments.push([1, wordCount]);
  }
  if (segments.length === 0 && wordCount > 0) segments.push([1, wordCount]);

  return { tokenCount: tokens.length, wordGlyphPos, segments };
}

// ---- Read glyphs & build outputs ----------------------------------------------

const glyphRows = db
  .prepare(
    `SELECT page_number, line_number, sura_number, ayah_number, position, min_x, max_x, min_y, max_y
     FROM glyphs WHERE ayah_number >= 1
     ORDER BY sura_number, ayah_number, position`,
  )
  .all();

/** glyphs per ayah key */
const glyphsByKey = new Map();
for (const row of glyphRows) {
  const key = `${row.sura_number}:${row.ayah_number}`;
  let list = glyphsByKey.get(key);
  if (!list) glyphsByKey.set(key, (list = []));
  list.push(row);
}

// Alignment guard: text tokens + trailing ayah marker == glyph count. A
// mismatch is FATAL only when the ayah is multi-segment (the word→glyph
// mapping is used); known single-segment quirks (e.g. a zero-width phantom
// glyph in 2:181) just downgrade the ayah to unsegmented.
let fatalMisaligned = 0;
let benignMisaligned = 0;
const analyses = new Map();
for (const [key, glyphs] of glyphsByKey) {
  const text = textByKey.get(key);
  if (!text) {
    console.error(`FATAL: no text for ${key}`);
    fatalMisaligned++;
    continue;
  }
  const [sura, ayah] = key.split(':').map(Number);
  const analysis = analyzeAyah(text, sura, ayah);
  if (analysis.tokenCount + 1 !== glyphs.length) {
    if (analysis.segments.length > 1) {
      console.error(
        `FATAL ALIGNMENT ${key} (multi-segment): tokens ${analysis.tokenCount} + marker != glyphs ${glyphs.length}`,
      );
      fatalMisaligned++;
      continue;
    }
    benignMisaligned++;
  }
  analyses.set(key, analysis);
}
if (fatalMisaligned > 0) {
  console.error(`FAILED: ${fatalMisaligned} multi-segment ayahs misaligned.`);
  process.exit(1);
}
if (benignMisaligned > 0) {
  console.log(`note: ${benignMisaligned} single-segment ayahs with benign glyph-count quirks.`);
}

/** Union boxes of a glyph subset, grouped by (page, line). Returns
 * Map<page, Map<line, box>> preserving line order. */
function unionBoxes(glyphs) {
  const byPage = new Map();
  for (const g of glyphs) {
    let lines = byPage.get(g.page_number);
    if (!lines) byPage.set(g.page_number, (lines = new Map()));
    const existing = lines.get(g.line_number);
    if (!existing) {
      lines.set(g.line_number, { minX: g.min_x, minY: g.min_y, maxX: g.max_x, maxY: g.max_y });
    } else {
      existing.minX = Math.min(existing.minX, g.min_x);
      existing.minY = Math.min(existing.minY, g.min_y);
      existing.maxX = Math.max(existing.maxX, g.max_x);
      existing.maxY = Math.max(existing.maxY, g.max_y);
    }
  }
  return byPage;
}

const toLineBoxes = (linesMap) =>
  [...linesMap.entries()]
    .sort(([a], [b]) => a - b)
    .map(([line, b]) => ({ line, x: b.minX, y: b.minY, w: b.maxX - b.minX, h: b.maxY - b.minY }));

// pages[page] -> ordered ayah entries
const pageEntries = new Map();
const segmentAudio = {};
let segmentedAyahs = 0;
let ayahLineCount = 0;

for (const [key, glyphs] of glyphsByKey) {
  const analysis = analyses.get(key);
  const [sura, ayah] = key.split(':').map(Number);
  const { wordGlyphPos, segments } = analysis;
  const multi = segments.length > 1;
  if (multi) segmentedAyahs++;

  // Whole-ayah boxes per page (existing output shape).
  const wholeByPage = unionBoxes(glyphs);

  // Per-segment glyph ranges: include trailing non-word glyphs up to the next
  // segment's first word (so waqf marks highlight with their phrase).
  const segRangesByPage = multi
    ? segments.map(([fromW, toW], i) => {
        const fromPos = wordGlyphPos[fromW - 1];
        const nextStart =
          i < segments.length - 1 ? wordGlyphPos[segments[i + 1][0] - 1] : glyphs.length + 1;
        const subset = glyphs.filter((g) => g.position >= fromPos && g.position < nextStart);
        return unionBoxes(subset);
      })
    : [];

  for (const [page, linesMap] of wholeByPage) {
    let entries = pageEntries.get(page);
    if (!entries) pageEntries.set(page, (entries = []));
    const lineBoxes = toLineBoxes(linesMap);
    ayahLineCount += lineBoxes.length;
    const entry = {
      sura,
      ayah,
      startLine: lineBoxes[0].line,
      endLine: lineBoxes[lineBoxes.length - 1].line,
      lines: lineBoxes.map(({ line: _line, ...box }) => box),
    };
    if (multi) {
      entry.segments = segRangesByPage.map((byPage) => ({
        lines: toLineBoxes(byPage.get(page) ?? new Map()).map(({ line: _line, ...box }) => box),
      }));
    }
    entries.push({ order: glyphs.find((g) => g.page_number === page).position, entry });
  }

  // Audio windows for multi-segment ayahs (word index in timings is 0-based).
  if (multi) {
    const timings = wordTimings[key];
    const wordWindow = new Map(); // 1-based word -> [start, end]
    if (Array.isArray(timings)) {
      for (const t of timings) {
        if (Array.isArray(t) && t.length >= 4) wordWindow.set(t[0] + 1, [t[2], t[3]]);
      }
    }
    const windows = segments.map(([fromW, toW]) => {
      const starts = [];
      const ends = [];
      for (let w = fromW; w <= toW; w++) {
        const win = wordWindow.get(w);
        if (win) {
          starts.push(win[0]);
          ends.push(win[1]);
        }
      }
      return starts.length ? [Math.min(...starts), Math.max(...ends)] : null;
    });
    if (windows.every((w) => w !== null)) segmentAudio[key] = windows;
  }
}

// Order entries within each page by first glyph position (reading order).
const out = { imageWidth: REFERENCE_WIDTH, imageHeight: REFERENCE_HEIGHT, pages: {} };
for (let page = 1; page <= TOTAL_PAGES; page++) {
  const entries = pageEntries.get(page) ?? [];
  // Reading order on a page: by (sura, ayah) — glyph position is per-ayah.
  entries.sort((a, b) => a.entry.sura - b.entry.sura || a.entry.ayah - b.entry.ayah);
  out.pages[page] = entries.map((e) => e.entry);
}

writeFileSync(outBoundsPath, JSON.stringify(out));
writeFileSync(outAudioPath, JSON.stringify(segmentAudio));

// ---- Report + spot checks ------------------------------------------------------

const segsOf = (key) => analyses.get(key)?.segments ?? [];
console.log(
  `Wrote ${outBoundsPath}: ${TOTAL_PAGES} pages, ${ayahLineCount} ayah-line boxes, ` +
    `${segmentedAyahs} multi-segment ayahs; audio windows for ${Object.keys(segmentAudio).length}.`,
);
console.log('2:255 segments:', JSON.stringify(segsOf('2:255')));
console.log('2:282 segments:', JSON.stringify(segsOf('2:282')));
console.log('1:1 segments:', JSON.stringify(segsOf('1:1')));
