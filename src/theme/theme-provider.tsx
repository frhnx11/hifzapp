import { DarkTheme as NavDarkTheme, ThemeProvider as NavThemeProvider } from 'expo-router';
import { createContext, type ReactNode, use, useMemo } from 'react';

import { darkTheme, type Theme } from './theme';

const ThemeContext = createContext<Theme | null>(null);

/**
 * Provides the design-token `Theme` to the tree and mirrors the palette into
 * React Navigation so router-owned surfaces match the app.
 *
 * The app is black & gold by design on every screen, so the theme is ALWAYS
 * dark regardless of the system scheme — following the system's light mode
 * made the navigation container white, which flashed through during screen
 * transitions (the "white blink" on back).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = darkTheme;

  const navigationTheme = useMemo(
    () => ({
      ...NavDarkTheme,
      colors: {
        ...NavDarkTheme.colors,
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.text,
        border: theme.colors.border,
        notification: theme.colors.danger,
      },
    }),
    [theme],
  );

  return (
    <ThemeContext value={theme}>
      <NavThemeProvider value={navigationTheme}>{children}</NavThemeProvider>
    </ThemeContext>
  );
}

/** Access the active {@link Theme}. Throws if used outside {@link ThemeProvider}. */
export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) {
    throw new Error('useTheme must be used within a <ThemeProvider>.');
  }
  return theme;
}
