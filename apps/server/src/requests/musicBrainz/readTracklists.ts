import { releasesAddress } from '@ValenceServer/requests/musicBrainz/releasesAddress';
import { MusicBrainzReleasePageSchema } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleasePageSchema';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import type { AlbumTrack } from '@ValenceContracts/schemas/MediaRequest';

type Tracklist = {
  trackCount: number;
  recordings: readonly string[];
  tracks: readonly AlbumTrack[];
};

const RELEASES_PER_PAGE = 100;

const MOST_PAGES = 10;

/**
 * The tracks of every official release an artist or a release group has, kept as the longest
 * edition of each release group: which recordings they are, what each track is called, how long it
 * runs, which recording it is and where it is on its disc. How many tracks a complete copy holds is
 * the standard edition's count, the one most of its releases share, the shorter where two tie, since
 * a deluxe reissue or a box set is pressed far less often and hardly anybody shares one. Read a page
 * at a time, since MusicBrainz answers once a second.
 *
 * @param web - The way out to the web, paced as MusicBrainz asks.
 * @param of - The artist, or the one release group, whose releases to read.
 * @returns Each release group's longest edition, by its id, with its standard edition's count;
 *   empty where MusicBrainz cannot be asked.
 */
const readTracklists = async (
  web: MusicWeb,
  of: { artist: string } | { releaseGroup: string },
): Promise<Map<string, Tracklist>> => {
  const longest = new Map<string, Tracklist>();
  const pressings = new Map<string, Map<number, number>>();

  for (let page = 0; page < MOST_PAGES; page += 1) {
    const read = MusicBrainzReleasePageSchema.safeParse(
      await web.json(releasesAddress(of, page, RELEASES_PER_PAGE)),
    );

    if (!read.success) {
      break;
    }

    for (const release of read.data.releases) {
      const group =
        release?.['release-group']?.id ?? ('releaseGroup' in of ? of.releaseGroup : null);

      if (release === null || group === null) {
        continue;
      }

      const trackCount = release.media.reduce((sum, medium) => sum + medium['track-count'], 0);
      const known = longest.get(group);
      const counted = pressings.get(group) ?? new Map<number, number>();

      counted.set(trackCount, (counted.get(trackCount) ?? 0) + 1);
      pressings.set(group, counted);

      if (known === undefined || trackCount > known.tracks.length) {
        longest.set(group, {
          trackCount,
          recordings: release.media.flatMap((medium) =>
            medium.tracks.flatMap((track) =>
              track.recording === null ? [] : [track.recording.id],
            ),
          ),
          tracks: release.media.flatMap((medium) =>
            medium.tracks.map((track, at) => ({
              title: track.title,
              seconds: track.length === null ? null : Math.round(track.length / 1000),
              recordingId: track.recording?.id ?? null,
              place: at + 1,
            })),
          ),
        });
      }
    }

    if ((page + 1) * RELEASES_PER_PAGE >= read.data['release-count']) {
      break;
    }
  }

  return new Map(
    [...longest].map(([group, tracklist]) => {
      const [standard] = [...(pressings.get(group) ?? [])].toSorted(
        ([count, times], [otherCount, otherTimes]) => otherTimes - times || count - otherCount,
      );

      return [group, { ...tracklist, trackCount: standard?.[0] ?? tracklist.trackCount }];
    }),
  );
};

export type { Tracklist };

export { readTracklists };
