/* oxlint-disable valence/no-hard-coded-strings -- ListenBrainz's own names for kinds of release, matched against what it sends */
import { nameKey } from '@ValenceServer/music/nameKey';
import { releaseGroupCoverUrl } from '@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl';
import { yearOfDate } from '@ValenceServer/requests/musicBrainz/yearOfDate';
import type { FoundRelease } from '@ValenceServer/requests/catalogue/FoundRelease';
import type { FreshRelease } from '@ValenceServer/requests/listenBrainz/FreshRelease';

const MOST_FOUND = 40;

const FULL_DATE = /^\d{4}-\d{2}-\d{2}$/;

const NEW_MUSIC: ReadonlySet<string> = new Set(['Album', 'EP']);

const CREDIT_SPLITS = /\s*(?:,|&|\band\b|\bfeat\.?|\bft\.?|\bfeaturing\b|\bx\b|\bwith\b)\s*/iu;

/**
 * Picks out of every record just out or on the way the ones by the artists in the library: an
 * album or EP whose credit names one of them, alone or among others, the ones to come first,
 * soonest first, then the ones out, newest first, and of those out on the same day the most
 * listened to first.
 *
 * @param fresh - Every record just out or on the way.
 * @param artists - The names of the artists in the library.
 * @param today - Today, as `YYYY-MM-DD`.
 * @returns The records, each as a title that can be asked for, with its date.
 */
const matchFreshReleases = (
  fresh: readonly FreshRelease[],
  artists: readonly string[],
  today: string,
): FoundRelease[] => {
  const ours = new Set(artists.map(nameKey));
  const found = fresh
    .filter(
      (release) =>
        FULL_DATE.test(release.date) &&
        release.type !== null &&
        NEW_MUSIC.has(release.type) &&
        [release.artist, ...release.artist.split(CREDIT_SPLITS)].some((name) =>
          ours.has(nameKey(name)),
        ),
    )
    .map((release) => ({
      title: {
        kind: 'album' as const,
        id: release.releaseGroupId,
        title: release.title,
        subtitle: release.artist,
        year: yearOfDate(release.date),
        overview: null,
        posterUrl: releaseGroupCoverUrl(release.releaseGroupId, {
          title: release.title,
          artist: release.artist,
        }),
      },
      date: release.date,
      isOut: release.date <= today,
      listens: release.listens,
    }));
  const unique = [...new Map(found.map((one) => [one.title.id, one])).values()];
  const coming = unique
    .filter((one) => !one.isOut)
    .sort((one, other) => one.date.localeCompare(other.date));
  const out = unique
    .filter((one) => one.isOut)
    .sort((one, other) => other.date.localeCompare(one.date) || other.listens - one.listens);

  return [...coming, ...out]
    .slice(0, MOST_FOUND)
    .map(({ title, date, isOut }) => ({ title, date, isOut }));
};

export { matchFreshReleases };
