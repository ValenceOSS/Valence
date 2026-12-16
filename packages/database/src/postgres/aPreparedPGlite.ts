import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { expect, onTestFinished } from 'vitest';

const PREPARING = new Map<string, Promise<Blob>>();

const SHARED = new Map<string, Promise<Shared | null>>();

type Shared = { client: PGlite; isLent: boolean };

const EVERY_TABLE = `SELECT quote_ident(table_schema) || '.' || quote_ident(table_name) AS "name" FROM information_schema.tables WHERE table_type = 'BASE TABLE' AND table_schema NOT IN ('pg_catalog', 'information_schema')`;

/**
 * Every table in a database, named as SQL can quote it.
 *
 * @param client - The database.
 * @returns The tables' quoted names.
 */
const tablesOf = async (client: PGlite): Promise<string[]> =>
  (await client.query<{ name: string }>(EVERY_TABLE)).rows.map(({ name }) => name);

/**
 * Whether a database holds no rows in any table, so emptying it puts it back as it was prepared.
 *
 * @param client - The database.
 * @returns Whether every table is empty.
 */
const isEmpty = async (client: PGlite): Promise<boolean> => {
  for (const table of await tablesOf(client)) {
    const { rows } = await client.query(`SELECT 1 FROM ${table} LIMIT 1`);

    if (rows.length > 0) {
      return false;
    }
  }

  return true;
};

/**
 * Puts a shared database back as it was prepared, rolling back any open transaction, forgetting session settings and deleting every row.
 *
 * @param client - The shared database.
 */
const emptied = async (client: PGlite): Promise<void> => {
  if (client.isInTransaction()) {
    await client.exec('ROLLBACK');
  }

  await client.exec('DISCARD ALL');

  const tables = await tablesOf(client);

  await client.exec(
    [
      'SET session_replication_role = replica;',
      ...tables.map((table) => `DELETE FROM ${table};`),
      'SET session_replication_role = DEFAULT;',
    ].join(' '),
  );
};

/**
 * The database this worker shares between its tests for one recipe, or null when its prepared copy holds rows.
 *
 * @param key - The recipe's key.
 * @param preparing - The prepared copy.
 * @returns The shared database, or null when the recipe cannot be shared.
 */
const theShared = async (key: string, preparing: Promise<Blob>): Promise<Shared | null> => {
  const known = await SHARED.get(key);

  if (known !== undefined && (known === null || !known.client.closed)) {
    return known;
  }

  const starting = (async (): Promise<Shared | null> => {
    const client = new PGlite({ loadDataDir: await preparing });

    if (await isEmpty(client)) {
      return { client, isLent: false };
    }

    await client.close();

    return null;
  })();

  SHARED.set(key, starting);

  return starting;
};

/**
 * Prepares a database once, keeps a copy of it in a file named for what went into it, and reads it
 * back from there next time.
 *
 * @param name - What the copy is, for its file name.
 * @param recipe - Everything that decides what the database holds, such as its migrations' SQL.
 * @param prepare - How to bring an empty database to that state.
 * @returns The copy, as PGlite dumps it.
 */
const aPreparedCopy = async (
  name: string,
  recipe: string,
  prepare: (client: PGlite) => Promise<void>,
): Promise<Blob> => {
  const kept = join(
    tmpdir(),
    `valence-${name}-${createHash('sha256').update(recipe).digest('hex').slice(0, 16)}.tar`,
  );
  const held = await readFile(kept).catch(() => null);

  if (held !== null) {
    return new Blob([held]);
  }

  const client = new PGlite();

  await prepare(client);

  const copy = await client.dumpDataDir('none');
  const writing = `${kept}.${process.pid.toString()}`;

  await client.close();
  await writeFile(writing, new Uint8Array(await copy.arrayBuffer()));
  await rename(writing, kept);

  return copy;
};

/**
 * A Postgres in memory, as it stands after a recipe, so a test that wants migrated tables gets them
 * without running every migration again, in this file, in another, or in another worker. The copy is
 * kept in a file named for its recipe, so changing a migration makes a new one. During a test, the
 * worker lends its one database for the recipe, emptied, and has it back when the test finishes;
 * a second asked for in the same test, or one for a recipe whose copy holds rows, is started from
 * the copy and closed once the test has finished. Outside a test, each call starts its own.
 *
 * @param name - What the copy is, for its file name.
 * @param recipe - Everything that decides what the database holds, such as its migrations' SQL.
 * @param prepare - How to bring an empty database to that state, run only when there is no copy.
 * @returns The database.
 */
const aPreparedPGlite = async (
  name: string,
  recipe: string,
  prepare: (client: PGlite) => Promise<void>,
): Promise<PGlite> => {
  const key = `${name}\n${recipe}`;
  const preparing = PREPARING.get(key) ?? aPreparedCopy(name, recipe, prepare);

  PREPARING.set(key, preparing);

  if (expect.getState().currentTestName === undefined) {
    return new PGlite({ loadDataDir: await preparing });
  }

  const shared = await theShared(key, preparing);

  if (shared !== null && !shared.isLent) {
    shared.isLent = true;
    await emptied(shared.client);
    onTestFinished(() => {
      shared.isLent = false;
    });

    return shared.client;
  }

  const client = new PGlite({ loadDataDir: await preparing });

  onTestFinished(() => client.close());

  return client;
};

export { aPreparedPGlite };
