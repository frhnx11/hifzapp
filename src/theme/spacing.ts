/**
 * Spacing scale (in density-independent pixels). Use these tokens for padding,
 * margins, and gaps to keep vertical/horizontal rhythm consistent across screens.
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export type Spacing = typeof spacing;
