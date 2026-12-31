import { songStretchesOf } from "@ValenceServer/onScreen/songStretchesOf";
import type { SoughtSong, Transcoder } from "@ValenceServer/transcoder/TranscoderClient";
import type { HeldSongs } from "@ValenceServer/onScreen/HeldOnScreen";
import type { SoundtrackSong } from "@ValenceServer/onScreen/findSoundtrack";
import type { TitleToLookThrough } from "@ValenceServer/onScreen/createOnScreenStore";

const ENOUGH_OF_THEM = 0.5;

const SOUNDTRACK_KEPT_MS = 60 * 60 * 1000;

type SongFinderOptions = {
  transcoder: Pick<Transcoder, "findSongs">;
  soundtrackOf: (title: string) => Promise<SoundtrackSong[]>;
  fileOf: (songs: readonly SoundtrackSong[]) => Promise<(string | null)[]>;
  readPreview: (url: string) => Promise<Uint8Array | null>;
  audioStreamIndexOf: (mediaId: string) => Promise<number | null>;
};

/**
 * Listens through a film or an episode for the songs on its soundtrack. A song in the music library
 * is listened for whole, and one that is not by its short preview, which finds only that part of it.
 * The episodes of a show share a soundtrack, so the last one read is held on to for a while.
 *
 * @param options - The media service, where soundtracks, songs' files and previews come from, and
 *   which of a title's sounds to listen to.
 * @returns A way to listen through one title, or nothing where too few of its songs could be had, so
 *   it is listened to once there are.
 */
const createSongFinder = ({
  transcoder,
  soundtrackOf,
  fileOf,
  readPreview,
  audioStreamIndexOf,
}: SongFinderOptions) => {
  const gather = async (title: string) => {
    const songs = await soundtrackOf(title);
    const files = await fileOf(songs);
    const sought: SoughtSong[] = [];
    let missed = 0;

    for (const [at, song] of songs.entries()) {
      const path = files[at] ?? null;

      if (path !== null) {
        sought.push({ id: song.id, path });
        continue;
      }

      if (song.previewUrl === null) {
        continue;
      }

      const clip = await readPreview(song.previewUrl).catch(() => null);

      if (clip === null) {
        missed += 1;
      } else {
        sought.push({ id: song.id, clip: Buffer.from(clip).toString("base64") });
      }
    }

    return {
      songs: new Map(songs.map((song) => [song.id, song])),
      sought,
      hasEnough: sought.length >= (sought.length + missed) * ENOUGH_OF_THEM,
    };
  };

  let held: { title: string; soundtrack: ReturnType<typeof gather>; readAt: number } | null = null;

  const soundtrackFor = (title: string): ReturnType<typeof gather> => {
    if (held?.title === title && Date.now() - held.readAt < SOUNDTRACK_KEPT_MS) {
      return held.soundtrack;
    }

    const soundtrack = gather(title);

    held = { title, soundtrack, readAt: Date.now() };

    return soundtrack;
  };

  return async (
    mediaId: string,
    title: TitleToLookThrough,
    correlationId: string,
  ): Promise<HeldSongs | null> => {
    const { songs, sought, hasEnough } = await soundtrackFor(title.title).catch((error: Error) => {
      held = null;

      throw error;
    });

    if (!hasEnough) {
      held = null;

      return null;
    }

    if (sought.length === 0) {
      return [];
    }

    const audioStreamIndex = await audioStreamIndexOf(mediaId);
    const heard = await transcoder.findSongs?.({
      inputPath: title.path,
      ...(audioStreamIndex === null ? {} : { audioStreamIndex }),
      songs: sought,
      correlationId,
    });

    return heard === undefined
      ? null
      : songStretchesOf(heard).flatMap(({ songId, startSeconds, endSeconds }) => {
          const song = songs.get(songId);

          return song === undefined
            ? []
            : [
                {
                  title: song.title,
                  artist: song.artist,
                  album: song.album,
                  startSeconds,
                  endSeconds,
                },
              ];
        });
  };
};

export { createSongFinder };
