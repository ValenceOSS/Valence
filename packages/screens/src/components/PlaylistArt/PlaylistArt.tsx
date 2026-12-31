import { cn } from "@ValenceLabs/core/functions/cn";
import { playlistArtworkUrl } from "@ValenceClient/music/fetchPlaylists";
import { EditorsArtwork } from "@ValenceScreens/components/EditorsArtwork/EditorsArtwork";
import { PlaylistCover } from "@ValenceScreens/components/PlaylistCover/PlaylistCover";
import { CoverLanding } from "@ValenceScreens/components/CoverLanding/CoverLanding";
import { useEditorsPlaylistOf } from "@ValenceScreens/music/useEditorsPlaylistOf";
import type { PlaylistArtProps } from "@ValenceScreens/components/PlaylistArt/PlaylistArt.types";

/**
 * A playlist's picture, the same wherever it is drawn: one that follows an editors' playlist still
 * being shown is drawn as that playlist's card is, and any other by its own cover.
 *
 * @param playlist - The playlist.
 * @param className - Its size and anything else the caller's layout needs.
 * @param travels - Whether a cover flying from the card pressed lands here.
 */
const PlaylistArt = ({ playlist, className, travels = false }: PlaylistArtProps) => {
  const editors = useEditorsPlaylistOf(playlist.catalogueUrl);
  const art =
    editors === null ? (
      <PlaylistCover
        name={playlist.name}
        albumIds={playlist.artworkAlbumIds}
        artwork={playlistArtworkUrl(playlist)}
        {...(className === undefined ? {} : { className })}
      />
    ) : (
      <span className={cn("block aspect-square shrink-0 overflow-hidden rounded-tile", className)}>
        <EditorsArtwork playlist={editors} />
      </span>
    );

  return travels ? (
    <CoverLanding
      names={[`playlist:${playlist.id}`]}
      isFinal
      {...(className === undefined ? {} : { className })}
    >
      {art}
    </CoverLanding>
  ) : (
    art
  );
};

PlaylistArt.displayName = "PlaylistArt";

export { PlaylistArt };
