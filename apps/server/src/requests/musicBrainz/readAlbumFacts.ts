import { z } from 'zod';
import type { AlbumFacts } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const MOST_GENRES = 3;

const ReleaseGroupSchema = z.object({
  'primary-type': z.string().nullish(),
  'secondary-types': z.array(z.string()).nullish(),
  'first-release-date': z.string().nullish(),
  genres: z.array(z.object({ name: z.string(), count: z.number().nullish() })).nullish(),
});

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
  const id = encodeURIComponent(musicBrainzId);
  const group = ReleaseGroupSchema.safeParse(
    await web.json(`https://musicbrainz.org/ws/2/release-group/${id}?inc=genres&fmt=json`),
  );

  if (!group.success) {
    return null;
  }

  const read = ReleasesSchema.safeParse(
    await web.json(
      `https://musicbrainz.org/ws/2/release?release-group=${id}&status=official&inc=labels+media&limit=100&fmt=json`,
    ),
  );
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

  const kinds = [group.data['primary-type'], ...(group.data['secondary-types'] ?? [])].filter(
    (kind): kind is string => kind !== null && kind !== undefined && kind !== '',
  );

  return {
    releasedOn:
      (group.data['first-release-date'] ?? '') === ''
        ? null
        : (group.data['first-release-date'] ?? null),
    type: kinds.length === 0 ? null : kinds.join(' · '),
    label: labelled?.label?.name ?? null,
    catalogueNumber:
      (labelled?.['catalog-number'] ?? '') === '' ? null : (labelled?.['catalog-number'] ?? null),
    formats: [...formatCounts.entries()]
      .sort((one, other) => other[1] - one[1])
      .map(([format]) => format),
    editions: read.success ? (read.data['release-count'] ?? releases.length) : 0,
    genres: [...(group.data.genres ?? [])]
      .sort((one, other) => (other.count ?? 0) - (one.count ?? 0))
      .slice(0, MOST_GENRES)
      .map((genre) => genre.name),
  };
};

export { readAlbumFacts };
