import { describe, expect, it } from '@jest/globals';

import type { AyahBounds } from '../ayah-data';
import { computeImageLayout, hitTestAyah, lineBoxToScreen } from '../geometry';

describe('reader geometry', () => {
  it('fits a same-aspect page 1:1 with no offset', () => {
    const layout = computeImageLayout(1260, 2038, 1260, 2038);
    expect(layout.scale).toBeCloseTo(1);
    expect(layout.offsetX).toBeCloseTo(0);
    expect(layout.offsetY).toBeCloseTo(0);
  });

  it('letterboxes horizontally when the screen is wider than the page', () => {
    const layout = computeImageLayout(2000, 2038, 1260, 2038);
    // height-constrained: rendered width < screen width, centered
    expect(layout.renderedHeight).toBeCloseTo(2038);
    expect(layout.renderedWidth).toBeCloseTo(1260);
    expect(layout.offsetX).toBeCloseTo(370);
  });

  it('scales a line box into screen space', () => {
    const layout = computeImageLayout(630, 1019, 1260, 2038); // half scale, no offset
    const rect = lineBoxToScreen({ x: 100, y: 200, w: 40, h: 20 }, layout);
    expect(rect.left).toBeCloseTo(50);
    expect(rect.top).toBeCloseTo(100);
    expect(rect.width).toBeCloseTo(20);
    expect(rect.height).toBeCloseTo(10);
  });

  it('hit-tests the ayah whose box contains the tap', () => {
    const layout = computeImageLayout(1260, 2038, 1260, 2038);
    const ayahs: AyahBounds[] = [
      { sura: 1, ayah: 1, startLine: 1, endLine: 1, lines: [{ x: 100, y: 100, w: 50, h: 30 }] },
      { sura: 1, ayah: 2, startLine: 3, endLine: 3, lines: [{ x: 300, y: 400, w: 80, h: 40 }] },
    ];
    expect(hitTestAyah(ayahs, 320, 410, layout)?.ayah).toBe(2);
    expect(hitTestAyah(ayahs, 120, 110, layout)?.ayah).toBe(1);
    expect(hitTestAyah(ayahs, 10, 10, layout)).toBeNull();
  });
});
