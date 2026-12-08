import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
import { EditorsShelfSchema } from '@ValenceContracts/schemas/MusicEditors';

const KeptSchema = z.object({
  shelves: z.array(EditorsShelfSchema),
  at: z.number(),
  leads: z.record(z.string(), z.string().nullable()),
});

type KeptShelves = z.infer<typeof KeptSchema>;

type EditorsShelvesFile = {
  load: () => Promise<KeptShelves | null>;
  save: (kept: KeptShelves) => Promise<void>;
};

/**
 * Keeps the editors' rows, and the lead artist found for each of their playlists, in a file on this
 * server's disk, so a restart starts from what was already read rather than reading it all again.
 *
 * @param file - Where the file is.
 * @returns The file, to load from and save to.
 */
const createEditorsShelvesFile = (file: string): EditorsShelvesFile => ({
  load: async () => {
    const text = await readFile(file, 'utf8').catch(() => null);

    if (text === null) {
      return null;
    }

    try {
      const kept = KeptSchema.safeParse(JSON.parse(text));

      return kept.success ? kept.data : null;
    } catch {
      return null;
    }
  },
  save: async (kept) => {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(kept));
  },
});

export type { EditorsShelvesFile, KeptShelves };

export { createEditorsShelvesFile };
