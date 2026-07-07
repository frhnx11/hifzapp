import type { Href } from 'expo-router';

/** A home menu item. `route`, when set, makes the tab navigate on tap. */
export type HomeTab = {
  key: string;
  label: string;
  route?: Href;
};

/** The centered home menu items, top to bottom. */
export const TAB_ITEMS: readonly HomeTab[] = [
  { key: 'lessons', label: 'Lessons', route: '/lessons' },
  { key: 'tracker', label: 'Tracker', route: '/tracker' },
  { key: 'quran', label: 'The Holy Quran', route: '/quran' },
  { key: 'settings', label: 'Settings', route: '/settings' },
];
