import { releasesAddress } from '@ValenceServer/requests/musicBrainz/releasesAddress';
import { MusicBrainzReleasePageSchema } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleasePageSchema';
import type { MusicBrainzRelease } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleasePageSchema';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import type { AlbumTrack } from '@ValenceContracts/schemas/MediaRequest';

type Tracklist = {
  trackCount: number;
  recordings: readonly string[];
  tracks: readonly AlbumTrack[];
};

type Spot = { place: number; disc: number | null };

type Edition = { times: number; discs: number; places: ReadonlyMap<string, Spot> };

const RELEASES_PER_PAGE = 100;

const MOST_PAGES = 10;

/**
 * Where each recording of a release is, its place on its disc and that disc where the release has
 * more than one, the first it is at where it is at two.
 *
 * @param release - The release.
 * @returns Each recording's place and disc.
 */
const placesOf = (release: MusicBrainzRelease): ReadonlyMap<string, Spot> => {
  const places = new Map<string, Spot>();

  for (const [disc, medium] of release.media.entries()) {
    for (const [at, track] of medium.tracks.entries()) {
      if (track.recording !== null && !places.has(track.recording.id)) {
        places.set(track.recording.id, {
          place: at + 1,
          disc: release.media.length > 1 ? disc + 1 : null,
        });
      }
    }
  }

  return places;
};

/**
 * The tracks of every official release an artist or a release group has, kept as the longest
 * edition of each release group: which recordings they are, what each track is called, how long it
 * runs, which recording it is and where it is on its disc. How many tracks a complete copy holds is
 * the standard edition's count, the one most of its releases share, the shorter where two tie, since
 * a deluxe reissue or a box set is pressed far less often and hardly anybody shares one; a track on
 * the standard edition is placed where that edition's pressing on the fewest discs has it, on a
 * disc only where that pressing has more than one, and only a bonus track where the longest edition
 * does. Read a page at a time, since MusicBrainz answers once a second.
 *
 * @param web - The way out to the web, paced as MusicBrainz asks.
 * @param of - The artist, or the one release group, whose releases to read.
 * @returns Each release group's longest edition, by its id, with its standard edition's count,
 *   places and discs; empty where MusicBrainz cannot be asked.
 */
const readTracklists = async (
  web: MusicWeb,
  of: { artist: string } | { releaseGroup: string },
): Promise<Map<string, Tracklist>> => {
  const longest = new Map<string, Tracklist>();
  const editions = new Map<string, Map<number, Edition>>();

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
      const pressed = editions.get(group) ?? new Map<number, Edition>();
      const edition = pressed.get(trackCount);

      pressed.set(
        trackCount,
        edition === undefined || release.media.length < edition.discs
          ? {
              times: (edition?.times ?? 0) + 1,
              discs: release.media.length,
              places: placesOf(release),
            }
          : { ...edition, times: edition.times + 1 },
      );
      editions.set(group, pressed);

      if (known === undefined || trackCount > known.tracks.length) {
        longest.set(group, {
          trackCount,
          recordings: release.media.flatMap((medium) =>
            medium.tracks.flatMap((track) =>
              track.recording === null ? [] : [track.recording.id],
            ),
          ),
          tracks: release.media.flatMap((medium, disc) =>
            medium.tracks.map((track, at) => ({
              title: track.title,
              seconds: track.length === null ? null : Math.round(track.length / 1000),
              recordingId: track.recording?.id ?? null,
              place: at + 1,
              disc: release.media.length > 1 ? disc + 1 : null,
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
      const [standard] = [...(editions.get(group) ?? [])].toSorted(
        ([count, edition], [otherCount, other]) =>
          other.times - edition.times || count - otherCount,
      );
      const places = standard?.[1].places;

      return [
        group,
        {
          ...tracklist,
          trackCount: standard?.[0] ?? tracklist.trackCount,
          tracks: tracklist.tracks.map((track) => {
            const spot =
              track.recordingId === null || track.recordingId === undefined
                ? undefined
                : places?.get(track.recordingId);

            return spot === undefined ? track : { ...track, ...spot };
          }),
        },
      ];
    }),
  );
};

export type { Tracklist };

export { readTracklists };
