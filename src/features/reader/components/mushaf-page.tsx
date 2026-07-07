import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { BRAND } from '@/theme/brand';

import { pageImageUrl } from '../constants';

type MushafPageProps = {
  page: number;
  width: number;
  height: number;
};

type Status = 'loading' | 'loaded' | 'error';

/**
 * A single full-screen mushaf page. The page image is shown whole
 * (`contentFit="contain"`) on a warm parchment backdrop, cached to disk after
 * first load. Shows a gold spinner while loading and a tap-to-retry on failure.
 */
export function MushafPage({ page, width, height }: MushafPageProps) {
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);

  return (
    <View style={[styles.container, { width, height }]}>
      <Image
        key={attempt}
        source={pageImageUrl(page)}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        cachePolicy="memory-disk"
        transition={200}
        onLoadStart={() => setStatus('loading')}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        accessibilityLabel={`Mushaf page ${page}`}
      />

      {status === 'loading' && (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator color={BRAND.gold} />
        </View>
      )}

      {status === 'error' && (
        <Pressable
          style={styles.overlay}
          accessibilityRole="button"
          accessibilityLabel={`Retry loading page ${page}`}
          onPress={() => {
            setStatus('loading');
            setAttempt((a) => a + 1);
          }}
        >
          <Text style={styles.errorText}>Couldn&apos;t load page {page}</Text>
          <Text style={styles.retryText}>Tap to retry</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FBF8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  errorText: {
    color: '#5A4B2A',
    fontSize: 15,
  },
  retryText: {
    color: BRAND.gold,
    fontSize: 15,
    fontWeight: '600',
  },
});
