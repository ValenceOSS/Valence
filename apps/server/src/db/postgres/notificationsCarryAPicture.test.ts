import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const MIGRATIONS = fileURLToPath(new URL('../../../drizzle/postgres/', import.meta.url));

const STARTING_POSTGRES_MS = 60_000;

const FILLING = '0196_notifications_carry_a_picture';

const JournalSchema = z.object({ entries: z.array(z.object({ tag: z.string() })) });

const PictureRowSchema = z.array(
  z.object({
    id: z.string(),
    picture: z.object({ kind: z.string(), mediaId: z.string() }).nullable(),
  }),
);

/**
 * Brings a database up to just before notifications carried a picture, with notifications of each
 * kind a server already holds, then runs the change.
 *
 * @returns The pictures each notification has now, by notification.
 */
const thePicturesAfterwards = async (): Promise<z.infer<typeof PictureRowSchema>> => {
  const client = new PGlite();
  const journal = JournalSchema.parse(
    JSON.parse(await readFile(`${MIGRATIONS}meta/_journal.json`, 'utf8')),
  );
  const tags = journal.entries.map((entry) => entry.tag);

  for (const tag of tags.slice(0, tags.indexOf(FILLING))) {
    await client.exec(await readFile(`${MIGRATIONS}${tag}.sql`, 'utf8'));
  }

  await client.exec(`
    INSERT INTO "user" ("id", "name", "email") VALUES ('dan', 'Dan', 'dan@valence.local');
    INSERT INTO "library" ("id", "name", "kind", "path") VALUES ('shows', 'Shows', 'shows', '/shows');
    INSERT INTO "series" ("id", "libraryId", "key", "title") VALUES
      ('ted', 'shows', 'ted', 'ted'),
      ('gone', 'shows', 'gone', 'Gone');
    INSERT INTO "media_item" ("id", "libraryId", "path", "title", "sizeBytes", "modifiedAtMs",
      "container", "durationSeconds", "videoCodec", "videoRange", "width", "height",
      "audioStreams", "subtitleStreams", "seriesId") VALUES
      ('ted-2', 'shows', '/shows/ted/2.mkv', 'Two', 1, 1, 'mkv', 1, 'hevc', 'sdr', 1, 1, '[]', '[]', 'ted'),
      ('ted-1', 'shows', '/shows/ted/1.mkv', 'One', 1, 1, 'mkv', 1, 'hevc', 'sdr', 1, 1, '[]', '[]', 'ted');
    INSERT INTO "notification" ("id", "userId", "event", "title", "body", "link") VALUES
      ('ready', 'dan', 'requests.available', '{}', '{}', '/?show=ted'),
      ('emptied', 'dan', 'media.added', '{}', '{}', '/?show=gone'),
      ('film', 'dan', 'media.added', '{}', '{}', '/?item=ted-1'),
      ('several', 'dan', 'media.added', '{}', '{}', NULL);
  `);

  await client.exec(await readFile(`${MIGRATIONS}${FILLING}.sql`, 'utf8'));

  const rows = await client.query('SELECT "id", "picture" FROM "notification" ORDER BY "id"');

  await client.close();

  return PictureRowSchema.parse(rows.rows);
};

describe('notifications carrying a picture', () => {
  it(
    'older ones about a programme are given its poster by way of one of its episodes, and nothing else is',
    async () => {
      expect(await thePicturesAfterwards()).toEqual([
        { id: 'emptied', picture: null },
        { id: 'film', picture: null },
        { id: 'ready', picture: { kind: 'title', mediaId: 'ted-1' } },
        { id: 'several', picture: null },
      ]);
    },
    STARTING_POSTGRES_MS,
  );
});
