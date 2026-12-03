import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';

type DiskAnswers = {
  read: (key: string, livesForMs: number) => Promise<JsonValue | undefined>;
  write: (key: string, value: JsonValue) => Promise<void>;
};

const KeptSchema = z.object({ keptAt: z.number(), value: JsonValueSchema });

/**
 * Answers from the web kept on disk, so a restart does not throw away what took a slow, rate-limited
 * site minutes to say: each kept in a file of its own named for its key, and taken as no answer at
 * all once it is older than it may live, or where it cannot be read.
 *
 * @param directory - Where the answers are kept.
 * @param now - The clock.
 * @returns A way to read a kept answer and to keep one.
 */
const createDiskAnswers = (directory: string, now: () => number = Date.now): DiskAnswers => {
  const fileOf = (key: string) =>
    join(directory, `${createHash('sha256').update(key).digest('hex')}.json`);

  return {
    read: async (key, livesForMs) => {
      const kept = await readFile(fileOf(key), 'utf8')
        .then((text) => KeptSchema.safeParse(JSON.parse(text)))
        .catch(() => null);

      return kept === null || !kept.success || now() - kept.data.keptAt > livesForMs
        ? undefined
        : kept.data.value;
    },

    write: async (key, value) => {
      const file = fileOf(key);
      const writing = `${file}.writing`;

      await mkdir(directory, { recursive: true })
        .then(async () => writeFile(writing, JSON.stringify({ keptAt: now(), value })))
        .then(async () => rename(writing, file))
        .catch(() => undefined);
    },
  };
};

export type { DiskAnswers };

export { createDiskAnswers };
