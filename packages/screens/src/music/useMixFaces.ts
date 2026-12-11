import { useQuery } from '@tanstack/react-query';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { pictureOf } from '@ValenceScreens/components/ArtistShelf/ArtistShelf';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';

type MixFacePicture = {
  id: string;
  name: string;
  src: string | null;
};

/**
 * The pictures of a mix's artists: the one the mix gives, else the artist's own from the library,
 * else the cover of an album of theirs.
 *
 * @param faces - The mix's artists.
 * @returns Each artist with the picture to draw.
 */
const useMixFaces = (faces: MusicMixSummary['faces']): MixFacePicture[] => {
  const artists = useQuery(musicQueries.artists());

  return faces.map((face) => {
    const artist = artists.data?.find((one) => one.id === face.id);
    const own = artist === undefined ? null : pictureOf(artist);

    return {
      id: face.id,
      name: face.name,
      src: face.pictureUrl ?? own ?? (face.albumId === null ? null : albumArtworkUrl(face.albumId)),
    };
  });
};

export type { MixFacePicture };

export { useMixFaces };
