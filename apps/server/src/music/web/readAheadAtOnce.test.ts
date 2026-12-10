import { describe, expect, it } from 'vitest';
import { readAheadAtOnce } from './readAheadAtOnce';

describe('readAheadAtOnce', () => {
  it('reads every item, no more than so many at once, starting with the first', async () => {
    const started: number[] = [];
    let reading = 0;
    let mostAtOnce = 0;

    await readAheadAtOnce([1, 2, 3, 4, 5, 6, 7], 3, async (item) => {
      started.push(item);
      reading += 1;
      mostAtOnce = Math.max(mostAtOnce, reading);
      await new Promise((resolve) => setTimeout(resolve, 1));
      reading -= 1;
    });

    expect(started).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(mostAtOnce).toBe(3);
  });

  it('carries on past one that fails', async () => {
    const read: number[] = [];

    await readAheadAtOnce([1, 2, 3], 1, (item) => {
      read.push(item);

      return item === 2 ? Promise.reject(new Error('no cover')) : Promise.resolve(item);
    });

    expect(read).toEqual([1, 2, 3]);
  });

  it('reads nothing from an empty list', async () => {
    await expect(readAheadAtOnce([], 4, () => Promise.resolve())).resolves.toBeUndefined();
  });
});
