import { albumArtworkUrl, fetchAlbum } from "@ValenceClient/music/fetchMusic";
import { CoverOrigin } from "@ValenceScreens/components/CoverOrigin/CoverOrigin";
import { takeOffCover } from "@ValenceScreens/music/coverFlight";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { useMyPlaylists } from "@ValenceClient/music/useMyPlaylists";
import { musicMenuFor } from "@ValenceScreens/music/musicMenuFor";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { useCardOrigin } from "@ValenceScreens/linking/useCardOrigin";
import { isPlayingFrom } from "@ValenceScreens/music/isPlayingFrom";
import type { MusicAlbum } from "@ValenceContracts/schemas/Music";
import type { AlbumShelfProps } from "@ValenceScreens/components/AlbumShelf/AlbumShelf.types";

/**
 * The line under an album's name where nobody says otherwise: who it is by and when.
 *
 * @param album - The album.
 * @returns The line.
 */
const byAndWhen = (album: MusicAlbum): string =>
  [album.year?.toString(), album.artist.name].filter((part) => part !== undefined).join(" · ");

/**
 * A shelf of albums under it, each opening its page or playing straight away — or
 * nothing at all where there are no albums, so a page never shows an empty heading.
 *
 * @param about - One line under the heading saying what the shelf holds and why.
 * @param heading - What the albums are.
 * @param albums - The albums.
 * @param detailOf - The line under each album's name.
 * @param layout - A rail to page through, a grid that wraps, or a grid that is the whole page.
 * @param action - Anything to do with the whole shelf, beside its heading.
 */
const AlbumShelf = ({
  heading,
  about,
  albums,
  detailOf = byAndWhen,
  layout = "rail",
  action,
}: AlbumShelfProps) => {
  const { open } = useMusicNavigation();
  const { state, player } = useMusicPlayer();
  const addingTo = useMyPlaylists();
  const cardOrigin = useCardOrigin();

  if (albums.length === 0) {
    return null;
  }

  return (
    <MusicShelf
      heading={heading}
      about={about}
      layout={layout}
      action={action}
      tiles={albums.map((album) => {
        const cover = (
          <MusicArtwork
            src={album.hasArtwork ? albumArtworkUrl(album.id) : null}
            label={album.title}
            {...cardOrigin(album.libraryId)}
            className="w-full"
          />
        );

        return {
          key: album.id,
          tile: (
            <MusicTile
              title={album.title}
              detail={detailOf(album)}
              artwork={<CoverOrigin name={`album:${album.id}`}>{cover}</CoverOrigin>}
              onOpen={() => {
                takeOffCover(`album:${album.id}`, cover);
                open({ kind: "album", id: album.id });
              }}
              menu={musicMenuFor(
                { kind: "album", id: album.id },
                album.title,
                player,
                open,
                addingTo,
              )}
              isPlaying={state.isPlaying && isPlayingFrom({ kind: "album", id: album.id }, state)}
              onPlay={() => {
                if (isPlayingFrom({ kind: "album", id: album.id }, state)) {
                  player.toggle();

                  return;
                }

                void fetchAlbum(album.id).then((read) => {
                  player.play(read.tracks, 0, {
                    source: { kind: "album", id: album.id, name: album.title },
                  });
                });
              }}
            />
          ),
        };
      })}
    />
  );
};

AlbumShelf.displayName = "AlbumShelf";

export { AlbumShelf };
