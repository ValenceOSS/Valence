import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { playlist } from '#dialect/Schema';
import { aHousehold } from '@ValenceServer/testing/aHousehold';
import { createDatabasePlaylistFolders } from './createDatabasePlaylistFolders';

const STARTING_POSTGRES_MS = 60_000;

/**
 * A household with two playlists to file, and the folders to file them in.
 *
 * @returns The folders and the playlists.
 */
const aShelf = async () => {
  const { db } = await aHousehold();
  const gym = randomUUID();
  const roadTrip = randomUUID();

  await db.insert(playlist).values([
    { id: gym, profileId: 'pat', name: 'Gym' },
    { id: roadTrip, profileId: 'pat', name: 'Road trip' },
  ]);

  return { folders: createDatabasePlaylistFolders(db), gym, roadTrip };
};

describe('createDatabasePlaylistFolders', { timeout: STARTING_POSTGRES_MS }, () => {
  it('keeps folders within folders, and files a playlist in one', async () => {
    const { folders, gym } = await aShelf();
    const moving = await folders.create('pat', 'Moving', null);
    const runs = await folders.create('pat', 'Runs', moving?.id ?? null);

    expect(await folders.file('pat', gym, runs?.id ?? null)).toBe(true);
    const read = await folders.read('pat');

    expect(read.folders.toSorted((left, right) => left.name.localeCompare(right.name))).toEqual([
      { id: moving?.id, parentId: null, name: 'Moving' },
      { id: runs?.id, parentId: moving?.id, name: 'Runs' },
    ]);
    expect(read.filed).toEqual([{ playlistId: gym, folderId: runs?.id }]);
  });

  it('refuses a folder of somebody else’s, and a folder inside itself', async () => {
    const { folders, gym } = await aShelf();
    const outer = await folders.create('pat', 'Outer', null);
    const inner = await folders.create('pat', 'Inner', outer?.id ?? null);

    expect(await folders.create('sam', 'Theirs', outer?.id ?? null)).toBeNull();
    expect(await folders.file('sam', gym, outer?.id ?? null)).toBe(false);
    expect(await folders.change('pat', outer?.id ?? '', { parentId: inner?.id ?? null })).toEqual({
      kind: 'loop',
    });
    expect(await folders.change('pat', inner?.id ?? '', { name: 'Renamed' })).toMatchObject({
      kind: 'changed',
      folder: { name: 'Renamed', parentId: outer?.id },
    });
  });

  it('moves what a removed folder held up to where it sat, and back to the top from there', async () => {
    const { folders, gym, roadTrip } = await aShelf();
    const outer = await folders.create('pat', 'Outer', null);
    const inner = await folders.create('pat', 'Inner', outer?.id ?? null);

    await folders.file('pat', gym, inner?.id ?? null);
    await folders.file('pat', roadTrip, outer?.id ?? null);

    expect(await folders.remove('pat', inner?.id ?? '')).toBe(true);
    expect(
      (await folders.read('pat')).filed.map((filing) => filing.folderId).filter(Boolean),
    ).toEqual([outer?.id, outer?.id]);

    expect(await folders.remove('pat', outer?.id ?? '')).toBe(true);
    expect(await folders.read('pat')).toEqual({ folders: [], filed: [] });
  });

  it('takes a playlist back out to the top', async () => {
    const { folders, gym } = await aShelf();
    const folder = await folders.create('pat', 'Moving', null);

    await folders.file('pat', gym, folder?.id ?? null);
    await folders.file('pat', gym, null);

    expect((await folders.read('pat')).filed).toEqual([]);
  });
});
