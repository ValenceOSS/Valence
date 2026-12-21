import { describe, expect, it } from 'vitest';
import { layoutRows } from './layoutRows';

const photo = (id: string, width: number, height: number) => ({
  id,
  src: `/${id}.webp`,
  width,
  height,
  alt: id,
});

describe('layoutRows', () => {
  it('fills each full row to the width exactly', () => {
    const rows = layoutRows(
      [photo('a', 300, 200), photo('b', 200, 300), photo('c', 400, 300), photo('d', 300, 200)],
      600,
      200,
      4,
    );
    const first = rows[0]!;
    const last = first.tiles.at(-1)!;
    expect(last.left + last.width).toBeCloseTo(600);
    expect(first.height).toBeLessThanOrEqual(200);
  });

  it('leaves a short last row at the target height', () => {
    const rows = layoutRows([photo('a', 300, 200)], 1000, 180, 4);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.height).toBe(180);
    expect(rows[0]!.tiles[0]!.width).toBe(270);
  });
});
