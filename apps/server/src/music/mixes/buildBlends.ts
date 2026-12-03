import { seededShuffle } from '@ValenceServer/music/mixes/seededShuffle';
import { say } from '@ValenceI18n/say';
import type { CatalogueSong } from '@ValenceServer/music/MusicService';
import type { Mix } from '@ValenceServer/music/mixes/Mix';
import type { PlayCount } from '@ValenceServer/music/mixes/MusicPlays';

type BlendMaterial = {
  songs: readonly CatalogueSong[];
  mine: readonly PlayCount[];
  others: readonly { id: string; name: string; lately: readonly PlayCount[] }[];
  seed: string;
};

const EACH = 15;

const ENOUGH = 8;

const MOST_COVERS = 4;

/**
 * The songs somebody played most of those they may hear, most played first.
 *
 * @param lately - What they played.
 * @param hearable - The songs that may be heard, by id.
 * @returns The songs.
 */
const mostPlayed = (
  lately: readonly PlayCount[],
  hearable: ReadonlyMap<string, CatalogueSong>,
): CatalogueSong[] =>
  lately
    .toSorted((one, other) => other.plays - one.plays)
    .flatMap((count) => {
      const song = hearable.get(count.trackId);

      return song === undefined ? [] : [song];
    });

/**
 * Makes a Blend with each other profile on the account who has played anything: the songs each of
 * the two plays most, taken in turn so neither drowns the other out, those both play coming once,
 * and only songs the profile it is made for may hear. A profile with too little in common to make a
 * mix worth playing gets none.
 *
 * @param material - The songs the profile may hear, what it played, what each other profile played,
 *   and the day's seed.
 * @returns A Blend for each other profile there is enough for.
 */
const buildBlends = ({ songs, mine, others, seed }: BlendMaterial): Mix[] => {
  const hearable = new Map(songs.map((song) => [song.id, song]));
  const ours = mostPlayed(mine, hearable).slice(0, EACH);

  return others.flatMap((other) => {
    const theirs = mostPlayed(other.lately, hearable).slice(0, EACH);
    const taken = new Set<string>();
    const blended: CatalogueSong[] = [];

    for (let at = 0; at < Math.max(ours.length, theirs.length); at += 1) {
      for (const song of [ours[at], theirs[at]]) {
        if (song !== undefined && !taken.has(song.id)) {
          taken.add(song.id);
          blended.push(song);
        }
      }
    }

    if (theirs.length === 0 || blended.length < ENOUGH) {
      return [];
    }

    const order = seededShuffle(blended, `${seed}:blend:${other.id}`);

    return [
      {
        id: `blend-${other.id}`,
        kind: 'blend' as const,
        title: say('server.music.mixes.blend', { name: other.name }),
        detail: say('server.music.mixes.blendDetail', { name: other.name }),
        trackIds: order.map((song) => song.id),
        coverAlbumIds: [...new Set(order.map((song) => song.albumId))].slice(0, MOST_COVERS),
        faces: [],
      },
    ];
  });
};

export { buildBlends };
