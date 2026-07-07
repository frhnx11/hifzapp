// Global Jest setup, appended after the jest-expo preset's own setup.
import { jest } from '@jest/globals';

// Reanimated 4's official mock transitively loads react-native-worklets, whose
// native init can't run under jsdom. Provide a minimal hand-rolled mock covering
// only the APIs the app uses, so animated components render synchronously.
jest.mock('react-native-reanimated', () => {
  // Layout-animation builders: each chained modifier returns the same object.
  const chainable: Record<string, () => unknown> = {};
  for (const key of [
    'delay',
    'duration',
    'springify',
    'damping',
    'stiffness',
    'mass',
    'build',
    'reduceMotion',
    'randomizeDelay',
    'withInitialValues',
    'withCallback',
    'getDelay',
    'getDuration',
  ]) {
    chainable[key] = () => chainable;
  }

  return {
    __esModule: true,
    default: { View: 'View', createAnimatedComponent: (component: unknown) => component },
    useSharedValue: (initial: unknown) => ({ value: initial }),
    useAnimatedStyle: (factory: () => unknown) => factory(),
    withTiming: (value: unknown) => value,
    withSpring: (value: unknown) => value,
    interpolateColor: () => 'rgba(0, 0, 0, 0)',
    runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
    // Used by react-native-gesture-handler's reanimated bridge (GestureDetector).
    useEvent: () => () => {},
    useHandler: () => ({ context: {}, doDependenciesDiffer: false, useWeb: false }),
    FadeIn: chainable,
    FadeInDown: chainable,
  };
});

// Native slider renders as a simple host view under jsdom.
jest.mock('@react-native-community/slider', () => ({ __esModule: true, default: 'Slider' }));

// Haptics are a no-op under jsdom.
jest.mock('expo-haptics', () => ({
  impactAsync: async () => {},
  selectionAsync: async () => {},
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

// Native-backed Expo view components render as simple host views under jsdom.
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));

// expo-audio is a native module; stub the player + status hooks for tests.
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({
    play: () => {},
    pause: () => {},
    replace: () => {},
    seekTo: async () => {},
  }),
  useAudioPlayerStatus: () => ({
    playing: false,
    didJustFinish: false,
    isLoaded: false,
    currentTime: 0,
  }),
}));

// Preserve expo-router's real exports (theme helpers, etc.) but stub the
// navigation hook so components that navigate can render without a router host.
jest.mock('expo-router', () => {
  const actual = jest.requireActual('expo-router') as Record<string, unknown>;
  return {
    ...actual,
    useRouter: () => ({
      push: () => {},
      back: () => {},
      navigate: () => {},
      replace: () => {},
      dismissTo: () => {},
    }),
  };
});

// Deterministic UUIDs for tests.
jest.mock('expo-crypto', () => {
  let counter = 0;
  return { randomUUID: () => `test-uuid-${++counter}` };
});

// In-memory fake of the tiny expo-sqlite surface `src/services/lessons-db.ts`
// uses, so the real store logic (create/list/find, dedupe, notify) runs in tests.
jest.mock('expo-sqlite', () => {
  const makeDb = () => {
    let userVersion = 0;
    const lessons: Record<string, unknown>[] = [];
    const daily: Record<string, unknown>[] = [];
    const settings = new Map<string, string>();
    return {
      execSync: (sql: string) => {
        const pragma = /PRAGMA user_version = (\d+)/.exec(sql);
        if (pragma) userVersion = Number(pragma[1]);
        // Bulk (param-less) deletes, as used by resetAllData — clear all rows.
        if (/DELETE FROM lessons/.test(sql)) lessons.length = 0;
        if (/DELETE FROM daily_progress/.test(sql)) daily.length = 0;
        if (/DELETE FROM settings/.test(sql)) settings.clear();
        // CREATE TABLE is a no-op for the in-memory fake.
      },
      withTransactionSync: (fn: () => void) => fn(),
      getFirstSync: (sql: string, params: unknown[] = []) => {
        if (sql.includes('PRAGMA user_version')) return { user_version: userVersion };
        if (sql.includes('FROM settings')) {
          const value = settings.get(String(params[0]));
          return value === undefined ? null : { value };
        }
        if (sql.includes('FROM daily_progress')) {
          const [lessonId, day] = params;
          return daily.find((r) => r.lesson_id === lessonId && r.day === day) ?? null;
        }
        if (sql.includes('WHERE id = ?')) {
          return lessons.find((l) => l.id === params[0]) ?? null;
        }
        if (sql.includes('FROM lessons')) {
          const [type, number] = params;
          return lessons.find((l) => l.type === type && l.number === number) ?? null;
        }
        return null;
      },
      getAllSync: (sql: string, params: unknown[] = []) => {
        if (sql.includes('FROM daily_progress')) {
          const prefix = String(params[0] ?? '').replace(/%$/, '');
          return daily.filter((r) => String(r.day).startsWith(prefix));
        }
        if (sql.includes('FROM lessons')) {
          return [...lessons].sort((a, b) => Number(b.created_at) - Number(a.created_at));
        }
        return [];
      },
      runSync: (sql: string, params: unknown[] = []) => {
        if (sql.includes('INSERT INTO lessons')) {
          const [id, type, number, title, start_page, status, created_at] = params;
          lessons.push({ id, type, number, title, start_page, status, created_at });
        } else if (sql.includes('DELETE FROM lessons')) {
          const [id] = params;
          const index = lessons.findIndex((l) => l.id === id);
          if (index >= 0) lessons.splice(index, 1);
        } else if (sql.includes('UPDATE lessons SET progress_position')) {
          const [position, stage, id] = params;
          const row = lessons.find((l) => l.id === id);
          if (row) {
            row.progress_position = position;
            row.progress_stage = stage;
          }
        } else if (sql.includes('INSERT INTO daily_progress')) {
          const [lesson_id, day, start_position, max_position] = params;
          daily.push({ lesson_id, day, start_position, max_position });
        } else if (sql.includes('UPDATE daily_progress SET max_position')) {
          const [max, lessonId, day] = params;
          const row = daily.find((r) => r.lesson_id === lessonId && r.day === day);
          if (row) row.max_position = max;
        } else if (sql.includes('INTO settings')) {
          const [key, value] = params;
          settings.set(String(key), String(value));
        }
      },
    };
  };
  return { openDatabaseSync: () => makeDb() };
});
