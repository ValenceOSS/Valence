/**
 * Where this server plays the preview of a Deezer track from, asking Deezer for a fresh link to it
 * each time, since Deezer's own links last only a while.
 *
 * @param trackId - The track's Deezer id.
 * @returns The preview's address on this server.
 */
const deezerPreviewUrl = (trackId: number): string =>
  `/api/music/catalogue/deezer-previews/${trackId.toString()}`;

export { deezerPreviewUrl };
