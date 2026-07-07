import { useSyncExternalStore } from 'react';

import { type Lesson, listLessons, subscribeToLessons } from '@/services/lessons-db';

export type { CreateLessonInput, Lesson, LessonType } from '@/services/lessons-db';
export { createLesson, deleteLesson, findLesson, getLesson } from '@/services/lessons-db';

// Cache the snapshot array so useSyncExternalStore sees a stable reference
// between mutations (it re-renders only when the store notifies).
let snapshot: Lesson[] | null = null;

// Permanent invalidation, independent of mounted components — a lesson created
// while nothing is subscribed must not leave a stale cache behind.
subscribeToLessons(() => {
  snapshot = null;
});

function getSnapshot(): Lesson[] {
  snapshot ??= listLessons();
  return snapshot;
}

/** The user's active lessons (newest first), kept live across all screens. */
export function useLessons(): Lesson[] {
  return useSyncExternalStore(subscribeToLessons, getSnapshot);
}
