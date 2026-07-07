/**
 * Semantic color tokens. Screens and components should reference these roles
 * (e.g. `colors.text`, `colors.primary`) rather than raw hex values, so light
 * and dark themes stay consistent and future re-theming is a single edit.
 */

export type ColorTokens = {
  /** App screen background. */
  background: string;
  /** Cards, sheets, and grouped content surfaces. */
  surface: string;
  /** Surfaces that sit above `surface` (menus, elevated cards). */
  surfaceElevated: string;
  /** Primary body text. */
  text: string;
  /** Secondary / supporting text. */
  textSecondary: string;
  /** De-emphasized text, placeholders, captions. */
  textMuted: string;
  /** Hairlines, dividers, input outlines. */
  border: string;
  /** Brand / primary action color. */
  primary: string;
  /** Tinted primary background (chips, subtle highlights). */
  primaryMuted: string;
  /** Foreground color for content placed on `primary`. */
  onPrimary: string;
  /** Positive / completed states. */
  success: string;
  /** Cautionary states. */
  warning: string;
  /** Errors / destructive states. */
  danger: string;
  /** Scrim behind modals and sheets. */
  overlay: string;
};

export const lightColors: ColorTokens = {
  background: '#FFFFFF',
  surface: '#F6F8F7',
  surfaceElevated: '#FFFFFF',
  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9AA1A9',
  border: '#E4E7E7',
  primary: '#0E7C66',
  primaryMuted: '#D8ECE6',
  onPrimary: '#FFFFFF',
  success: '#12805C',
  warning: '#B45309',
  danger: '#B42318',
  overlay: 'rgba(17, 24, 39, 0.45)',
};

export const darkColors: ColorTokens = {
  background: '#0B0F0E',
  surface: '#141A18',
  surfaceElevated: '#1C2422',
  text: '#F3F4F6',
  textSecondary: '#C2C8C5',
  textMuted: '#868E8A',
  border: '#26302D',
  primary: '#3CC4A3',
  primaryMuted: '#123027',
  onPrimary: '#04110D',
  success: '#3CC4A3',
  warning: '#F0A44E',
  danger: '#F87171',
  overlay: 'rgba(0, 0, 0, 0.6)',
};
