/**
 * Black & gold brand palette, shared across screens (home menu, Qur'an list, …).
 *
 * Kept as a standalone module (not part of the `src/theme` token barrel) for now.
 * When we do the full black/gold theming pass, these will fold into the global
 * light/dark token system.
 */
export const BRAND = {
  /** Primary gold for text, borders, and accents. */
  gold: '#D4AF37',
  /** Lighter gold for highlights / gradients. */
  goldSoft: '#E7C86A',
  /** Gold hairline border on tabs (translucent). */
  goldHairline: 'rgba(212, 175, 55, 0.35)',
  /** Warm ivory used for the wordmark and any non-gold text. */
  ivory: '#F5EFE0',
  /** Translucent black fill for the glassy tabs. */
  tabFill: 'rgba(12, 12, 14, 0.55)',
  /** Slightly warmer, more opaque fill while a tab is pressed. */
  tabFillPressed: 'rgba(24, 20, 8, 0.72)',
  /** Vertical scrim over the background image (top → bottom). */
  scrim: ['rgba(0, 0, 0, 0.30)', 'rgba(0, 0, 0, 0.55)', 'rgba(0, 0, 0, 0.88)'] as const,
} as const;
