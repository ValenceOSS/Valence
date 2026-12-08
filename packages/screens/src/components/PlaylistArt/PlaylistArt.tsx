import { useQuery } from '@tanstack/react-query';
import { cn } from '@ValenceUI/cn';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { playlistArtworkUrl } from '@ValenceClient/music/fetchPlaylists';
import { EditorsArtwork } from '@ValenceScreens/components/EditorsArtwork/EditorsArtwork';
import { PlaylistCover } from '@ValenceScreens/components/PlaylistCover/PlaylistCover';
import type { PlaylistArtProps } from './PlaylistArt.types';

/**
 * A playlist's picture, the same wherever it is drawn: one that follows an editors' playlist still
 * being shown is drawn as that playlist's card is, and any other by its own cover.
 *
 * @param playlist - The playlist.
 * @param className - Its size and anything else the caller's layout needs.
 */
const PlaylistArt = ({ playlist, className }: PlaylistArtProps) => {
  const followed = useQuery({
    ...musicQueries.editors(),
    enabled: playlist.catalogueUrl !== null,
    select: (shelves) =>
      shelves
        .flatMap((shelf) => shelf.playlists)
        .find((one) => one.url === playlist.catalogueUrl) ?? null,
  });

  return followed.data === null || followed.data === undefined ? (
    <PlaylistCover
      name={playlist.name}
      albumIds={playlist.artworkAlbumIds}
      artwork={playlistArtworkUrl(playlist)}
      {...(className === undefined ? {} : { className })}
    />
  ) : (
    <span className={cn('block aspect-square shrink-0 overflow-hidden rounded-md', className)}>
      <EditorsArtwork playlist={followed.data} />
    </span>
  );
};

PlaylistArt.displayName = 'PlaylistArt';

export { PlaylistArt };
