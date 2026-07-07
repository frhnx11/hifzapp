/**
 * Typed access to public runtime configuration.
 *
 * Only `EXPO_PUBLIC_`-prefixed variables are inlined into the client bundle by
 * Expo's Metro bundler, so they are safe to read directly from `process.env`.
 * Never store secrets here — see `.env.example`.
 */
export const env = {
  /** Base URL for the Qur'an content & audio API. Empty until configured. */
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? '',
} as const;

export type Env = typeof env;
