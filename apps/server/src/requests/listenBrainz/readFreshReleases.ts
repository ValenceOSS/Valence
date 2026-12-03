import { z } from 'zod';
import type { FreshRelease } from '@ValenceServer/requests/listenBrainz/FreshRelease';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const AROUND_DAYS = 90;

const FreshSchema = z.object({
  payload: z.object({
    releases: z.array(
      z
        .object({
          release_group_mbid: z.string().uuid(),
          release_name: z.string(),
          artist_credit_name: z.string(),
          release_date: z.string(),
          release_group_primary_type: z.string().nullable().catch(null),
          listen_count: z.number().nullable().catch(null),
        })
        .nullable()
        .catch(null),
    ),
  }),
});

/**
 * Reads every record ListenBrainz knows of that came out in the last three months or is due in the
 * next three, from its feed of fresh releases, which is drawn from MusicBrainz and needs no key.
 *
 * @param web - The way out to the web.
 * @returns The records, or nothing where ListenBrainz could not be read — it sometimes answers an
 *   automated caller with a page for people instead.
 */
const readFreshReleases = async (web: MusicWeb): Promise<FreshRelease[] | null> => {
  const read = FreshSchema.safeParse(
    await web.json(
      `https://api.listenbrainz.org/1/explore/fresh-releases/?days=${AROUND_DAYS.toString()}&past=true&future=true&sort=release_date`,
    ),
  );

  return read.success
    ? read.data.payload.releases.flatMap((release) =>
        release === null
          ? []
          : [
              {
                releaseGroupId: release.release_group_mbid,
                title: release.release_name,
                artist: release.artist_credit_name,
                date: release.release_date,
                type: release.release_group_primary_type,
                listens: release.listen_count ?? 0,
              },
            ],
      )
    : null;
};

export { readFreshReleases };
