import { describe, expect, it, vi } from 'vitest';
import { aPreparedPGlite } from './aPreparedPGlite';
import type { PGlite } from '@electric-sql/pglite';

const aTableRecipe = (name: string) =>
  `CREATE TABLE "kept" ("id" text PRIMARY KEY); -- ${name} ${String(Date.now())}`;

const preparedBy = (recipe: string) =>
  vi.fn(async (empty: PGlite) => {
    await empty.exec(recipe);
  });

describe('aPreparedPGlite', () => {
  it('prepares a database once, and starts every one after it from a copy', async () => {
    const recipe = aTableRecipe('once');
    const prepare = preparedBy(recipe);

    const one = await aPreparedPGlite('test', recipe, prepare);
    const two = await aPreparedPGlite('test', recipe, prepare);

    await one.exec(`INSERT INTO "kept" VALUES ('only in one')`);

    expect(prepare).toHaveBeenCalledOnce();
    expect((await two.query('SELECT * FROM "kept"')).rows).toEqual([]);
    expect((await one.query('SELECT * FROM "kept"')).rows).toHaveLength(1);
  }, 30_000);

  describe('between tests', () => {
    const recipe = aTableRecipe('lent');
    const lent: PGlite[] = [];

    it('lends a test the database it shares', async () => {
      const client = await aPreparedPGlite('test', recipe, preparedBy(recipe));

      lent.push(client);
      await client.exec(`INSERT INTO "kept" VALUES ('left behind')`);
      await client.exec(`BEGIN; INSERT INTO "kept" VALUES ('never committed')`);

      expect(client.isInTransaction()).toBe(true);
    }, 30_000);

    it('lends the next test the same database, emptied and out of any transaction', async () => {
      const client = await aPreparedPGlite('test', recipe, preparedBy(recipe));

      expect(client).toBe(lent[0]);
      expect(client.isInTransaction()).toBe(false);
      expect((await client.query('SELECT * FROM "kept"')).rows).toEqual([]);
    }, 30_000);

    it('starts another to share once a test has closed it', async () => {
      const first = await aPreparedPGlite('test', recipe, preparedBy(recipe));

      await first.close();

      const next = await aPreparedPGlite('test', recipe, preparedBy(recipe));

      expect(next).not.toBe(first);
      expect(next.closed).toBe(false);
    }, 30_000);
  });

  describe('a recipe whose copy holds rows', () => {
    const recipe = `${aTableRecipe('seeded')}\nINSERT INTO "kept" VALUES ('seed');`;
    const started: PGlite[] = [];

    it('is started from its copy for one test', async () => {
      const client = await aPreparedPGlite('test', recipe, preparedBy(recipe));

      started.push(client);

      expect((await client.query('SELECT * FROM "kept"')).rows).toEqual([{ id: 'seed' }]);
    }, 30_000);

    it('is started again for the next, rows and all, rather than shared', async () => {
      const client = await aPreparedPGlite('test', recipe, preparedBy(recipe));

      expect(client).not.toBe(started[0]);
      expect((await client.query('SELECT * FROM "kept"')).rows).toEqual([{ id: 'seed' }]);
    }, 30_000);
  });
});
