/* oxlint-disable valence/no-hard-coded-strings -- MusicBrainz's own names for kinds of release, matched against what it sends */
import { creditedArtistOf } from '@ValenceServer/requests/musicBrainz/creditedArtistOf';
import { readReleaseGroupsBetween } from '@ValenceServer/requests/musicBrainz/readReleaseGroupsBetween';
import { releaseGroupCoverUrl } from '@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl';
import { yearOfDate } from '@ValenceServer/requests/musicBrainz/yearOfDate';
import { releaseTypeOf } from '@ValenceServer/requests/musicBrainz/releaseTypeOf';
import type { FoundRelease } from '@ValenceServer/requests/catalogue/FoundRelease';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const DAY_MS = 24 * 60 * 60 * 1000;

const RECENT_DAYS = 90;

const AHEAD_DAYS = 365;

const MOST_FOUND = 40;

const FULL_DATE = /^\d{4}-\d{2}-\d{2}$/;

const NOT_NEW_MUSIC: ReadonlySet<string> = new Set([
  'Compilation',
  'Live',
  'Remix',
  'DJ-mix',
  'Demo',
]);

/**
 * Finds the records the artists somebody listens to have just put out or have on the way: every
 * album and EP of theirs MusicBrainz dates to the last three months or the coming year, the ones
 * still to come first, soonest first, then the ones out, newest first. A record dated only to its
 * year or month is left out, since whether it is out yet cannot be told, and so are compilations,
 * live recordings, remixes and demos, which are not new music.
 *
 * @param web - The way out to the web.
 * @param artists - The artists, each by MusicBrainz id where it is known.
 * @param findArtist - Finds an artist's MusicBrainz id by name, for one without.
 * @param today - Today, as `YYYY-MM-DD`.
 * @returns The records, each as a title that can be asked for, with its date.
 */
const findMusicReleases = async (
  web: MusicWeb,
  artists: readonly { name: string; musicBrainzId: string | null }[],
  findArtist: (name: string) => Promise<string | null>,
  today: string,
): Promise<FoundRelease[]> => {
  const now = Date.parse(today);
  const from = new Date(now - RECENT_DAYS * DAY_MS).toISOString().slice(0, 10);
  const to = new Date(now + AHEAD_DAYS * DAY_MS).toISOString().slice(0, 10);
  const found: FoundRelease[] = [];
  const seen = new Set<string>();

  for (const artist of artists) {
    const artistId = artist.musicBrainzId ?? (await findArtist(artist.name));

    if (artistId === null) {
      continue;
    }

    for (const group of await readReleaseGroupsBetween(web, artistId, from, to)) {
      const date = group['first-release-date'];
      const at = Date.parse(date);

      if (
        !FULL_DATE.test(date) ||
        seen.has(group.id) ||
        group['secondary-types'].some((type) => NOT_NEW_MUSIC.has(type)) ||
        at < now - RECENT_DAYS * DAY_MS ||
        at > now + AHEAD_DAYS * DAY_MS
      ) {
        continue;
      }

      seen.add(group.id);

      const by = creditedArtistOf(group) ?? artist.name;

      found.push({
        title: {
          kind: 'album',
          id: group.id,
          title: group.title,
          subtitle: by,
          year: yearOfDate(date),
          overview: null,
          posterUrl: releaseGroupCoverUrl(group.id, {
            title: group.title,
            artist: by,
            type: releaseTypeOf(group['primary-type'], group['secondary-types']),
          }),
        },
        date,
        isOut: at <= now,
      });
    }
  }

  const coming = found.filter((one) => !one.isOut).sort((a, b) => a.date.localeCompare(b.date));
  const out = found.filter((one) => one.isOut).sort((a, b) => b.date.localeCompare(a.date));

  return [...coming, ...out].slice(0, MOST_FOUND);
};

export { findMusicReleases };
