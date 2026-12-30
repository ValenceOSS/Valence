import type {
  OnScreen,
  PersonOnScreen,
  SongOnScreen,
  Stretch,
} from '@ValenceContracts/schemas/OnScreen';

type Moment = {
  people: readonly PersonOnScreen[];
  song: SongOnScreen | null;
};

/**
 * Who is on screen and which song is playing at a moment of a title.
 *
 * @param onScreen - Who appears in it and what plays in it, and when.
 * @param seconds - The moment.
 * @returns The people, as they are credited, and the song, if one is playing.
 */
const onScreenAt = (onScreen: OnScreen, seconds: number): Moment => {
  const isNow = ({ startSeconds, endSeconds }: Stretch): boolean =>
    startSeconds <= seconds && seconds <= endSeconds;

  return {
    people: onScreen.people.filter((person) => person.appearances.some(isNow)),
    song: onScreen.songs.find(isNow) ?? null,
  };
};

export type { Moment };

export { onScreenAt };
