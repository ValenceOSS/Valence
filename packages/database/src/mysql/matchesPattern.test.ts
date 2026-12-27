import { beforeAll, describe, expect, it } from 'vitest';
import { PLAYGROUND } from '#dialect/PLAYGROUND';
import { aPlayground } from '#dialect/aPlayground';
import { matchesPattern } from './matchesPattern';
import type { AnyDatabase } from '#dialect/AnyDatabase';

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values([
    { id: 'a', name: 'The [Élan] Vital' },
    { id: 'b', name: 'Arrival' },
  ]);
}, 30_000);

describe('matchesPattern', () => {
  it('finds the text a regular expression matches anywhere', async () => {
    const found = await db
      .select({ id: PLAYGROUND.id })
      .from(PLAYGROUND)
      .where(matchesPattern(PLAYGROUND.name, '\\[[ÉE]lan\\]\\s+(?:V|W)'));

    expect(found).toEqual([{ id: 'a' }]);
  });
});
