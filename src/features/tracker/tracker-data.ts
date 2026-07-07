import { useCallback, useSyncExternalStore } from 'react';

import { getDailyAyahCounts, subscribeToLessons } from '@/services/lessons-db';

// Cache one Map per month so useSyncExternalStore sees stable references;
// any store mutation (lesson created / progress saved) invalidates everything.
let cache = new Map<string, Map<string, number>>();
subscribeToLessons(() => {
  cache = new Map();
});

/** Ayahs completed per day ('YYYY-MM-DD' → count) for a month, kept live. */
export function useDailyCounts(year: number, month: number): Map<string, number> {
  const getSnapshot = useCallback(() => {
    const key = `${year}-${month}`;
    let counts = cache.get(key);
    if (!counts) {
      counts = getDailyAyahCounts(year, month);
      cache.set(key, counts);
    }
    return counts;
  }, [year, month]);

  return useSyncExternalStore(subscribeToLessons, getSnapshot);
}
