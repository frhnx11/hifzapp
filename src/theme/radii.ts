/**
 * Border-radius scale (in density-independent pixels). `pill` produces fully
 * rounded ends for badges, pills, and circular controls.
 */

export const radii = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  pill: 9999,
} as const;

export type Radii = typeof radii;
