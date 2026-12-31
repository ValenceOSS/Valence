import type { MusicNowPlaying } from "@ValenceContracts/schemas/MusicRemote";
import type { NowListening, NowReading } from "@ValenceContracts/schemas/BookRemote";
import type { PresenceEntry } from "@ValenceServer/presence/PresenceService";
import type { Activity } from "@ValenceServer/screenTime/Activity";

type DeviceReaders = {
  musicOn: (clientId: string) => MusicNowPlaying | null;
  listeningOn: (clientId: string) => NowListening | null;
  readingOn: (clientId: string) => NowReading | null;
  readingAgeOf: (clientId: string) => number | null;
  episodeOf?: (profileId: string) => string | null;
};

const READING_COUNTS_FOR_MS = 3 * 60_000;

/**
 * What one open copy of Valence is doing that screen time counts, if anything: a video, a song, a
 * chapter of an audiobook, a podcast episode its profile is listening to, or a book being read. Something loaded but paused is still held, so a
 * pause does not lose what is being let finish, though only playing counts towards the day. A book
 * open on a page nobody has turned for a few minutes is left, since it may only be lying open.
 *
 * @param entry - The open copy, as presence has it.
 * @param readers - What music and books each copy says it is playing or reading.
 * @returns What it is doing, or nothing.
 */
const activityOf = (entry: PresenceEntry, readers: DeviceReaders): Activity | null => {
  const { clientId } = entry;
  const { playback } = entry;

  if (playback !== null) {
    return {
      clientId,
      kind: "video",
      itemId: playback.mediaId,
      isPlaying: playback.isPlaying,
      transcoderSessionId: playback.transcoderSessionId,
    };
  }

  const song = readers.musicOn(clientId);

  if (song !== null) {
    return {
      clientId,
      kind: "music",
      itemId: song.trackId,
      isPlaying: song.isPlaying,
      transcoderSessionId: null,
    };
  }

  const listening = readers.listeningOn(clientId);

  if (listening !== null) {
    return {
      clientId,
      kind: "books",
      itemId: listening.chapterId,
      isPlaying: listening.isPlaying,
      transcoderSessionId: null,
    };
  }

  const episode = entry.profileId === null ? null : (readers.episodeOf?.(entry.profileId) ?? null);

  if (episode !== null) {
    return { clientId, kind: "music", itemId: episode, isPlaying: true, transcoderSessionId: null };
  }

  const reading = readers.readingOn(clientId);
  const age = readers.readingAgeOf(clientId);

  return reading === null || age === null || age > READING_COUNTS_FOR_MS
    ? null
    : {
        clientId,
        kind: "reading",
        itemId: reading.bookId,
        isPlaying: true,
        transcoderSessionId: null,
      };
};

export type { DeviceReaders };

export { activityOf };
