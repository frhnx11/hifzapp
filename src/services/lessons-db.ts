import { randomUUID } from 'expo-crypto';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

/** What a lesson covers: a whole juz or a whole surah. */
export type LessonType = 'juz' | 'surah';

export type Lesson = {
  id: string;
  type: LessonType;
  /** Juz number (1–30) or surah number (1–114). */
  number: number;
  /** Display title, e.g. "Surah Yā-Sīn" or "Juz 30 · ʿAmma". */
  title: string;
  /** Mushaf page (1–604) where this lesson's material begins. */
  startPage: number;
  status: 'active';
  createdAt: number;
  /** Saved place: 1-based ayah position within the lesson… */
  progressPosition: number;
  /** …and the 0-based stage (slide) index within that ayah's program. */
  progressStage: number;
};

export type CreateLessonInput = Omit<
  Lesson,
  'id' | 'status' | 'createdAt' | 'progressPosition' | 'progressStage'
>;

const SCHEMA_VERSION = 4;

let db: SQLiteDatabase | null = null;

/** Lazily open the database and apply pending migrations. */
function getDb(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync('hifzapp.db');
    migrate(db);
  }
  return db;
}

function migrate(database: SQLiteDatabase) {
  const row = database.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;

  database.withTransactionSync(() => {
    if (version < 1) {
      database.execSync(
        `CREATE TABLE IF NOT EXISTS lessons (
           id TEXT PRIMARY KEY NOT NULL,
           type TEXT NOT NULL,
           number INTEGER NOT NULL,
           title TEXT NOT NULL,
           start_page INTEGER NOT NULL,
           status TEXT NOT NULL DEFAULT 'active',
           created_at INTEGER NOT NULL
         );`,
      );
    }
    if (version < 2) {
      database.execSync(
        `ALTER TABLE lessons ADD COLUMN progress_position INTEGER NOT NULL DEFAULT 1;`,
      );
      database.execSync(
        `ALTER TABLE lessons ADD COLUMN progress_stage INTEGER NOT NULL DEFAULT 0;`,
      );
    }
    if (version < 3) {
      // Per-lesson, per-local-day activity for the Tracker calendar. No FK on
      // purpose — history must survive lesson deletion.
      database.execSync(
        `CREATE TABLE IF NOT EXISTS daily_progress (
           lesson_id TEXT NOT NULL,
           day TEXT NOT NULL,
           start_position INTEGER NOT NULL,
           max_position INTEGER NOT NULL,
           PRIMARY KEY (lesson_id, day)
         );`,
      );
    }
    if (version < 4) {
      database.execSync(
        `CREATE TABLE IF NOT EXISTS settings (
           key TEXT PRIMARY KEY NOT NULL,
           value TEXT NOT NULL
         );`,
      );
    }
    database.execSync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}

// -- change notification (keeps useLessons() live across screens) ------------

const listeners = new Set<() => void>();

export function subscribeToLessons(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) listener();
}

// -- queries ------------------------------------------------------------------

type LessonRow = {
  id: string;
  type: string;
  number: number;
  title: string;
  start_page: number;
  status: string;
  created_at: number;
  progress_position: number;
  progress_stage: number;
};

function toLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    type: row.type as LessonType,
    number: row.number,
    title: row.title,
    startPage: row.start_page,
    status: 'active',
    createdAt: row.created_at,
    progressPosition: row.progress_position ?? 1,
    progressStage: row.progress_stage ?? 0,
  };
}

/** All active lessons, newest first. */
export function listLessons(): Lesson[] {
  const rows = getDb().getAllSync<LessonRow>(
    `SELECT * FROM lessons WHERE status = 'active' ORDER BY created_at DESC`,
  );
  return rows.map(toLesson);
}

/** Look up a lesson by id. */
export function getLesson(id: string): Lesson | null {
  const row = getDb().getFirstSync<LessonRow>(`SELECT * FROM lessons WHERE id = ?`, [id]);
  return row ? toLesson(row) : null;
}

/** The active lesson for a given juz/surah, if one exists. */
export function findLesson(type: LessonType, number: number): Lesson | null {
  const row = getDb().getFirstSync<LessonRow>(
    `SELECT * FROM lessons WHERE status = 'active' AND type = ? AND number = ?`,
    [type, number],
  );
  return row ? toLesson(row) : null;
}

// -- daily activity (Tracker) --------------------------------------------------

/** Local calendar day as YYYY-MM-DD. */
function localDay(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

type DailyRow = {
  lesson_id: string;
  day: string;
  start_position: number;
  max_position: number;
};

/** Upsert a lesson's activity for a day: the first touch snapshots where the
 * lesson stood (`startPosition`), then the day's max position only grows. */
function recordDailyProgress(
  lessonId: string,
  startPosition: number,
  position: number,
  day: string,
) {
  const database = getDb();
  const row = database.getFirstSync<DailyRow>(
    `SELECT * FROM daily_progress WHERE lesson_id = ? AND day = ?`,
    [lessonId, day],
  );
  if (!row) {
    database.runSync(
      `INSERT INTO daily_progress (lesson_id, day, start_position, max_position)
       VALUES (?, ?, ?, ?)`,
      [lessonId, day, startPosition, Math.max(position, startPosition)],
    );
  } else if (position > row.max_position) {
    database.runSync(`UPDATE daily_progress SET max_position = ? WHERE lesson_id = ? AND day = ?`, [
      position,
      lessonId,
      day,
    ]);
  }
}

/**
 * Total ayahs completed per day for a month (1-based), summed across all
 * lessons: Σ max(0, day's max position − position at day start), keyed by
 * 'YYYY-MM-DD'. Days without activity are absent.
 */
export function getDailyAyahCounts(year: number, month: number): Map<string, number> {
  const prefix = `${year}-${String(month).padStart(2, '0')}-%`;
  const rows = getDb().getAllSync<DailyRow>(`SELECT * FROM daily_progress WHERE day LIKE ?`, [
    prefix,
  ]);
  const counts = new Map<string, number>();
  for (const row of rows) {
    const done = Math.max(0, row.max_position - row.start_position);
    counts.set(row.day, (counts.get(row.day) ?? 0) + done);
  }
  return counts;
}

/**
 * Create (and persist) a new active lesson. If one already exists for the same
 * juz/surah, returns the existing lesson instead of creating a duplicate.
 */
export function createLesson(input: CreateLessonInput, day = localDay()): Lesson {
  const existing = findLesson(input.type, input.number);
  if (existing) return existing;

  const lesson: Lesson = {
    ...input,
    id: randomUUID(),
    status: 'active',
    createdAt: Date.now(),
    progressPosition: 1,
    progressStage: 0,
  };
  getDb().runSync(
    `INSERT INTO lessons (id, type, number, title, start_page, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      lesson.id,
      lesson.type,
      lesson.number,
      lesson.title,
      lesson.startPage,
      lesson.status,
      lesson.createdAt,
    ],
  );
  // Starting a lesson counts its first ayah as the day's activity (position
  // semantics match the lesson cards: "on ayah N" = N completed).
  recordDailyProgress(lesson.id, 0, 1, day);
  notify();
  return lesson;
}

/** Save where the user is in a lesson (1-based ayah position, 0-based stage). */
export function updateLessonProgress(
  id: string,
  position: number,
  stage: number,
  day = localDay(),
): void {
  const before = getLesson(id);
  getDb().runSync(`UPDATE lessons SET progress_position = ?, progress_stage = ? WHERE id = ?`, [
    position,
    stage,
    id,
  ]);
  if (before) recordDailyProgress(id, before.progressPosition, position, day);
  notify();
}

/** Permanently delete a lesson. */
export function deleteLesson(id: string): void {
  getDb().runSync(`DELETE FROM lessons WHERE id = ?`, [id]);
  notify();
}

/**
 * Wipe everything: all lessons, all tracker history, and every saved setting.
 * Rep settings revert to defaults (getRepSettings falls back when unset). The
 * schema (and its version) is left intact — this clears rows, not tables.
 */
export function resetAllData(): void {
  getDb().withTransactionSync(() => {
    getDb().execSync(`DELETE FROM lessons`);
    getDb().execSync(`DELETE FROM daily_progress`);
    getDb().execSync(`DELETE FROM settings`);
  });
  notify();
}

// -- settings ------------------------------------------------------------------

/** How many times each kind of listen slide repeats. */
export type RepSettings = {
  /** Hearing a brand-new ayah. */
  listen: number;
  /** Merging an ayah with the previous one. */
  pairJoin: number;
  /** All other merges: halfway, from chapter start, chapter joins. */
  otherJoins: number;
};

export const DEFAULT_REPS: RepSettings = { listen: 7, pairJoin: 5, otherJoins: 3 };

export const REPS_MIN = 1;
export const REPS_MAX = 10;

const clampReps = (value: number) => Math.min(Math.max(Math.round(value), REPS_MIN), REPS_MAX);

function getSetting(key: string): string | null {
  const row = getDb().getFirstSync<{ value: string }>(`SELECT value FROM settings WHERE key = ?`, [
    key,
  ]);
  return row?.value ?? null;
}

/** Current rep settings (defaults where unset), each clamped to 1–10. */
export function getRepSettings(): RepSettings {
  const read = (key: keyof RepSettings) => {
    const raw = getSetting(`reps.${key}`);
    const parsed = raw === null ? Number.NaN : Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? clampReps(parsed) : DEFAULT_REPS[key];
  };
  return { listen: read('listen'), pairJoin: read('pairJoin'), otherJoins: read('otherJoins') };
}

/** Persist one rep setting (clamped to 1–10) and notify subscribers. */
export function setRepSetting(key: keyof RepSettings, value: number): void {
  getDb().runSync(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`, [
    `reps.${key}`,
    String(clampReps(value)),
  ]);
  notify();
}
