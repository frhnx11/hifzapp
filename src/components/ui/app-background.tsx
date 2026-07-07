import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import defaultBackground from '@/assets/images/background.jpg';

type AppBackgroundProps = ViewProps & {
  /** Image shown behind the content. Defaults to the app's Qur'an backdrop. */
  source?: ImageSource | number;
  /** Gradient scrim drawn over the image (top → bottom). At least two stops. */
  scrimColors?: readonly [string, string, ...string[]];
  children?: ReactNode;
};

const DEFAULT_SCRIM = ['rgba(0, 0, 0, 0.25)', 'rgba(0, 0, 0, 0.6)'] as const;

/**
 * Full-screen backdrop: a cover-fit background image with a dark gradient scrim
 * for legibility, rendering its children above both. Reusable across screens.
 */
export function AppBackground({
  source = defaultBackground,
  scrimColors = DEFAULT_SCRIM,
  style,
  children,
  ...rest
}: AppBackgroundProps) {
  return (
    <View style={[styles.root, style]} {...rest}>
      <Image
        source={source}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        priority="high"
        cachePolicy="memory-disk"
        transition={400}
      />
      <LinearGradient colors={scrimColors} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
