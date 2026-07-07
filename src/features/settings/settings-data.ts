import { useSyncExternalStore } from 'react';

import { getRepSettings, type RepSettings, subscribeToLessons } from '@/services/lessons-db';

export { resetAllData, setRepSetting } from '@/services/lessons-db';
export type { RepSettings };

let snapshot: RepSettings | null = null;
subscribeToLessons(() => {
  snapshot = null;
});

function getSnapshot(): RepSettings {
  snapshot ??= getRepSettings();
  return snapshot;
}

/** The user's rep settings, kept live across all screens. */
export function useRepSettings(): RepSettings {
  return useSyncExternalStore(subscribeToLessons, getSnapshot);
}
