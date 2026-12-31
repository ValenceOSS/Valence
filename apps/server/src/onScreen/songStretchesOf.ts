import { addToGroup } from "@ValenceCore/functions/addToGroup";
import { joinedStretches } from "@ValenceServer/onScreen/joinedStretches";
import type { Stretch } from "@ValenceContracts/schemas/OnScreen";
import type { HeardSong } from "@ValenceServer/transcoder/TranscoderClient";

const CERTAIN = 24;

const SAME_PLAYING_SECONDS = 30;

type SongStretch = Stretch & { songId: string };

type WeighedStretch = SongStretch & { landmarks: number };

const overlapOf = (one: Stretch, other: Stretch): number =>
  Math.min(one.endSeconds, other.endSeconds) - Math.max(one.startSeconds, other.startSeconds);

/**
 * Works out when each song plays in a film from the passages it was heard in. A song's chorus comes
 * round again, so a recording of one passage is heard faintly in the others: a faint passage counts
 * where it joins onto one heard for certain, and never on its own. Where two songs seem to play at
 * once, the one heard better is kept, since one often borrows from the other.
 *
 * @param heard - The passages each song was heard in, and how much of it agreed.
 * @returns When each song plays, in order.
 */
const songStretchesOf = (heard: readonly HeardSong[]): SongStretch[] => {
  const bySong = new Map<string, HeardSong[]>();

  for (const one of heard) {
    addToGroup(bySong, one.songId, one);
  }

  const playing: WeighedStretch[] = [...bySong].flatMap(([songId, passages]) =>
    joinedStretches(passages, SAME_PLAYING_SECONDS).map((stretch) => ({
      ...stretch,
      songId,
      landmarks: Math.max(
        ...passages.filter((one) => overlapOf(one, stretch) >= 0).map((one) => one.landmarks),
      ),
    })),
  );
  const kept: WeighedStretch[] = [];

  for (const one of playing
    .filter((stretch) => stretch.landmarks >= CERTAIN)
    .toSorted((left, right) => right.landmarks - left.landmarks)) {
    if (kept.every((better) => overlapOf(one, better) <= 0)) {
      kept.push(one);
    }
  }

  return kept
    .toSorted((one, other) => one.startSeconds - other.startSeconds)
    .map(({ songId, startSeconds, endSeconds }) => ({ songId, startSeconds, endSeconds }));
};

export { songStretchesOf };
