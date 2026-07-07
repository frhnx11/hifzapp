import { type ColorTokens, darkColors, lightColors } from './colors';
import { type Radii, radii } from './radii';
import { type Spacing, spacing } from './spacing';
import {
  type Fonts,
  fonts,
  type FontSizes,
  fontSizes,
  type FontWeights,
  fontWeights,
  type LineHeights,
  lineHeights,
} from './typography';

export type ColorScheme = 'light' | 'dark';

/** The full design-token surface consumed via `useTheme()`. */
export type Theme = {
  scheme: ColorScheme;
  colors: ColorTokens;
  spacing: Spacing;
  radii: Radii;
  fonts: Fonts;
  fontSizes: FontSizes;
  fontWeights: FontWeights;
  lineHeights: LineHeights;
};

const shared = { spacing, radii, fonts, fontSizes, fontWeights, lineHeights };

export const lightTheme: Theme = { scheme: 'light', colors: lightColors, ...shared };
export const darkTheme: Theme = { scheme: 'dark', colors: darkColors, ...shared };
