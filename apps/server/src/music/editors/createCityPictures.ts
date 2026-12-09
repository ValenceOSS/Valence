import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const EDGE = 600;

const LONGEST_PLACE = 80;

const SummarySchema = z.object({
  originalimage: z.object({ source: z.string().url() }).optional(),
  thumbnail: z.object({ source: z.string().url() }).optional(),
});

type CityPictures = {
  read: (place: string) => Promise<Uint8Array | null>;
  forget: () => Promise<void>;
};

/**
 * A place's name as a file is named for it: lower-case letters and digits, joined by dashes.
 *
 * @param place - The place.
 * @returns The name, or nothing where there is nothing left of it.
 */
const fileNameOf = (place: string): string | null => {
  const named = place
    .toLocaleLowerCase('en')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/gu, '');

  return named === '' ? null : named;
};

/**
 * The pictures of cities that a city's chart is drawn on: the photograph at the head of the city's
 * Wikipedia article, read through Wikipedia's free summary API, squared, and kept on this server's
 * disk so each is read only once.
 *
 * @param options - Where to keep them, the way out to the web, and what to tell of each one made
 *   and each city no photograph was found for.
 * @returns The pictures, and a way to throw every one away to be read again.
 */
const createCityPictures = ({
  directory,
  web,
  onMade = () => undefined,
  onMissing = () => undefined,
}: {
  directory: string;
  web: Pick<MusicWeb, 'json' | 'bytes'>;
  onMade?: (place: string, address: string) => void;
  onMissing?: (place: string) => void;
}): CityPictures => ({
  forget: () => rm(directory, { recursive: true, force: true }),
  read: async (place) => {
    const name = place.trim().slice(0, LONGEST_PLACE);
    const fileName = fileNameOf(name);

    if (fileName === null) {
      return null;
    }

    const file = join(directory, `${fileName}.jpg`);
    const kept = await readFile(file).catch(() => null);

    if (kept !== null) {
      return new Uint8Array(kept);
    }

    const summary = SummarySchema.safeParse(
      await web.json(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replaceAll(' ', '_'))}`,
      ),
    );
    const address = summary.success
      ? (summary.data.originalimage?.source ?? summary.data.thumbnail?.source ?? null)
      : null;
    const photo = address === null ? null : await web.bytes(address);

    if (photo === null || address === null) {
      onMissing(name);

      return null;
    }

    const square = new Uint8Array(
      await sharp(photo)
        .resize(EDGE, EDGE, { fit: 'cover' })
        .jpeg({ quality: 84 })
        .toBuffer()
        .catch(() => Buffer.alloc(0)),
    );

    if (square.length === 0) {
      return null;
    }

    await mkdir(directory, { recursive: true });
    await writeFile(file, square);
    onMade(name, address);

    return square;
  },
});

export type { CityPictures };

export { createCityPictures };
