import type { z } from 'zod';
import type { DeezerSong } from '@ValenceServer/music/web/deezer/DeezerSong';
import type { DeezerTrackSchema } from '@ValenceServer/music/web/deezer/DeezerTrackSchema';

/**
 * A song as Deezer lists it, with what a mix needs of it: what it is called, who it is by, the album
 * it is on and that album's cover.
 *
 * @param track - The track as Deezer sends it.
 * @returns The song.
 */
const songOfDeezerTrack = (track: z.infer<typeof DeezerTrackSchema>): DeezerSong => ({
  title: track.title,
  artist: track.artist.name,
  album: track.album?.title ?? null,
  coverUrl: track.album?.cover_medium ?? null,
});

export { songOfDeezerTrack };
