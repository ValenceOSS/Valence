import { readAlbumGroup } from '@ValenceServer/requests/musicBrainz/readAlbumGroup';
import { releaseFactsAddress } from '@ValenceServer/requests/musicBrainz/releaseFactsAddress';
import { z } from 'zod';
import type { AlbumFacts } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const MOST_GENRES = 3;

const ReleasesSchema = z.object({
  'release-count': z.number().nullish(),
  releases: z.array(
    z.object({
      date: z.string().nullish(),
      'label-info': z
        .array(
          z.object({
            'catalog-number': z.string().nullish(),
            label: z.object({ name: z.string() }).nullish(),
          }),
        )
        .nullish(),
      media: z.array(z.object({ format: z.string().nullish() })).nullish(),
    }),
  ),
});

/**
 * What MusicBrainz says of an album beyond its songs: the day it first came out, what kind of
 * release it is, the label and catalogue number of its first official edition, the formats it came
 * out on, most common first, how many official editions there are, and its genres as MusicBrainz's
 * editors voted them.
 *
 * @param web - The way out to the web, paced as MusicBrainz asks.
 * @param musicBrainzId - The album's release group's MusicBrainz id.
 * @returns The facts, or nothing where MusicBrainz does not know it or cannot be asked.
 */
const readAlbumFacts = async (
  web: Pick<MusicWeb, 'json'>,
  musicBrainzId: string,
): Promise<AlbumFacts | null> => {
  const group = await readAlbumGroup(web, musicBrainzId);

  if (group === null) {
    return null;
  }

  const read = ReleasesSchema.safeParse(await web.json(releaseFactsAddress(musicBrainzId)));
  const releases = read.success ? read.data.releases : [];
  const first = [...releases]
    .filter((release) => (release.date ?? '') !== '')
    .sort((one, other) => (one.date ?? '').localeCompare(other.date ?? ''))[0];
  const labelled = (first?.['label-info'] ?? []).find((info) => info.label !== null);
  const formatCounts = new Map<string, number>();

  for (const release of releases) {
    for (const format of new Set((release.media ?? []).map((medium) => medium.format ?? ''))) {
      if (format !== '') {
        formatCounts.set(format, (formatCounts.get(format) ?? 0) + 1);
      }
    }
  }

  const kinds = [group['primary-type'], ...group['secondary-types']].filter(
    (kind): kind is string => kind !== null && kind !== '',
  );

  return {
    releasedOn: group['first-release-date'] === '' ? null : group['first-release-date'],
    type: kinds.length === 0 ? null : kinds.join(' · '),
    label: labelled?.label?.name ?? null,
    catalogueNumber:
      (labelled?.['catalog-number'] ?? '') === '' ? null : (labelled?.['catalog-number'] ?? null),
    formats: [...formatCounts.entries()]
      .sort((one, other) => other[1] - one[1])
      .map(([format]) => format),
    editions: read.success ? (read.data['release-count'] ?? releases.length) : 0,
    genres: [...group.genres]
      .sort((one, other) => other.count - one.count)
      .slice(0, MOST_GENRES)
      .map((genre) => genre.name),
  };
};

export { readAlbumFacts };
