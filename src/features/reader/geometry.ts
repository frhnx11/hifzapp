import type { AyahBounds, LineBox } from './ayah-data';

/** The on-screen rect + uniform scale for a contain-fitted page. */
export type ImageLayout = {
  offsetX: number;
  offsetY: number;
  renderedWidth: number;
  renderedHeight: number;
  /** rendered pixels per reference pixel */
  scale: number;
};

export type ScreenRect = { left: number; top: number; width: number; height: number };

/**
 * Contain-fit a reference-sized page (`refWidth × refHeight`) into the screen,
 * returning the centered on-screen rect and the uniform scale, so highlight
 * boxes and taps map 1:1 between reference space and the displayed image.
 */
export function computeImageLayout(
  screenWidth: number,
  screenHeight: number,
  refWidth: number,
  refHeight: number,
): ImageLayout {
  const imageAspect = refWidth / refHeight;
  const screenAspect = screenWidth / screenHeight;

  let renderedWidth: number;
  let renderedHeight: number;
  if (screenAspect > imageAspect) {
    renderedHeight = screenHeight;
    renderedWidth = screenHeight * imageAspect;
  } else {
    renderedWidth = screenWidth;
    renderedHeight = screenWidth / imageAspect;
  }

  return {
    renderedWidth,
    renderedHeight,
    offsetX: (screenWidth - renderedWidth) / 2,
    offsetY: (screenHeight - renderedHeight) / 2,
    scale: refWidth === 0 ? 0 : renderedWidth / refWidth,
  };
}

/** Map one reference-space line box to a screen-space rect. */
export function lineBoxToScreen(box: LineBox, layout: ImageLayout): ScreenRect {
  return {
    left: layout.offsetX + box.x * layout.scale,
    top: layout.offsetY + box.y * layout.scale,
    width: box.w * layout.scale,
    height: box.h * layout.scale,
  };
}

/** Screen-space rectangles for every line an ayah occupies. */
export function ayahScreenRects(ayah: AyahBounds, layout: ImageLayout): ScreenRect[] {
  return ayah.lines.map((box) => lineBoxToScreen(box, layout));
}

/** Return the ayah whose box contains a screen-space tap, or null. */
export function hitTestAyah(
  ayahs: readonly AyahBounds[],
  screenX: number,
  screenY: number,
  layout: ImageLayout,
): AyahBounds | null {
  if (layout.scale === 0) return null;
  const refX = (screenX - layout.offsetX) / layout.scale;
  const refY = (screenY - layout.offsetY) / layout.scale;
  for (const ayah of ayahs) {
    for (const box of ayah.lines) {
      if (refX >= box.x && refX <= box.x + box.w && refY >= box.y && refY <= box.y + box.h) {
        return ayah;
      }
    }
  }
  return null;
}
