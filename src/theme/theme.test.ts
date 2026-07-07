import { describe, expect, it } from '@jest/globals';

import { darkTheme, lightTheme } from './theme';

describe('theme tokens', () => {
  it('exposes matching color roles across light and dark themes', () => {
    expect(Object.keys(lightTheme.colors).sort()).toEqual(Object.keys(darkTheme.colors).sort());
  });

  it('labels each theme with its scheme', () => {
    expect(lightTheme.scheme).toBe('light');
    expect(darkTheme.scheme).toBe('dark');
  });

  it('shares the same spacing and radii scales', () => {
    expect(lightTheme.spacing).toBe(darkTheme.spacing);
    expect(lightTheme.radii).toBe(darkTheme.radii);
  });
});
