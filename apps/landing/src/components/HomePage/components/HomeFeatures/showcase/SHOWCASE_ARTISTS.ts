import type { MusicArtist } from '@ValenceContracts/schemas/Music';
import { SHOWCASE_ALBUMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_ALBUMS';

const SHOWCASE_ARTISTS: readonly MusicArtist[] = [
  ...new Map(SHOWCASE_ALBUMS.map((album) => [album.artist.id, album])).values(),
].map((album) => ({
  id: album.artist.id,
  libraryId: album.libraryId,
  name: album.artist.name,
  hasImage: false,
  imageAlbumId: album.id,
  albumCount: SHOWCASE_ALBUMS.filter((one) => one.artist.id === album.artist.id).length,
  trackCount: album.trackCount,
  isFavourite: true,
}));

export { SHOWCASE_ARTISTS };
