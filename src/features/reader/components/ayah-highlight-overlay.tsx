import { StyleSheet, View } from 'react-native';

import type { AyahBounds } from '../ayah-data';
import { ayahScreenRects, type ImageLayout } from '../geometry';

type Props = {
  /** All ayahs to highlight on the current page (single selection or a range). */
  ayahs: readonly AyahBounds[];
  layout: ImageLayout;
};

/** Translucent gold rectangles over each line the highlighted ayahs occupy. */
export function AyahHighlightOverlay({ ayahs, layout }: Props) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {ayahs.flatMap((ayah) =>
        ayahScreenRects(ayah, layout).map((r) => (
          <View
            key={`${ayah.sura}:${ayah.ayah}:${r.top}:${r.left}`}
            style={[styles.rect, { left: r.left, top: r.top, width: r.width, height: r.height }]}
          />
        )),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rect: {
    position: 'absolute',
    backgroundColor: 'rgba(212, 175, 55, 0.25)',
    borderColor: 'rgba(212, 175, 55, 0.55)',
    borderWidth: 1,
    borderRadius: 4,
  },
});
