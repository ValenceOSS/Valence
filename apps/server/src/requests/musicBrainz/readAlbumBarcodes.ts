import { z } from 'zod';
import { releaseFactsAddress } from '@ValenceServer/requests/musicBrainz/releaseFactsAddress';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const BarcodedSchema = z.object({
  releases: z
    .array(
      z.object({
        barcode: z.string().nullable().catch(null),
        date: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});

/**
 * The barcodes of an album's official editions, the first to come out first, from the same list of
 * releases its label and formats are read from, so reading them asks MusicBrainz nothing more.
 *
 * @param web - The way out to the web, paced as MusicBrainz asks.
 * @param releaseGroupId - The album's release group.
 * @returns The barcodes, each once; none where MusicBrainz has none or cannot be asked.
 */
const readAlbumBarcodes = async (
  web: Pick<MusicWeb, 'json'>,
  releaseGroupId: string,
): Promise<string[]> => {
  const read = BarcodedSchema.safeParse(await web.json(releaseFactsAddress(releaseGroupId)));
  const releases = read.success ? read.data.releases : [];
  const dated = releases.toSorted((one, other) =>
    (one.date || '9999').localeCompare(other.date || '9999'),
  );

  return [
    ...new Set(dated.flatMap((release) => (release.barcode ? [release.barcode.trim()] : []))),
  ].filter((barcode) => barcode !== '');
};

export { readAlbumBarcodes };
