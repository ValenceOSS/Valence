import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { useOpenEditorsPlaylist } from "@ValenceClient/music/useOpenEditorsPlaylist";
import { writeMusicView } from "@ValenceClient/music/musicView";
import { EditorsArtwork } from "@ValenceScreens/components/EditorsArtwork/EditorsArtwork";
import { CoverWaiting } from "@ValenceScreens/components/CoverWaiting/CoverWaiting";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { EditorsPlaylistViewProps } from "@ValenceScreens/components/MusicPage/components/EditorsPlaylistView/EditorsPlaylistView.types";
import { t } from "@ValenceI18n/t";

/**
 * The page a playlist the catalogues' editors made opens on at once, its cover flown to the middle
 * from the card and a spinner under it while it is read from the catalogue and matched against the
 * library, then giving way to the playlist's own page in its place, the cover flying on into its
 * head — so pressing one moves straight away, and going back returns to where it was
 * pressed.
 *
 * @param editorsId - Which of the editors' playlists, as the shelves name it.
 */
const EditorsPlaylistView = ({ editorsId }: EditorsPlaylistViewProps) => {
  const shelves = useQuery(musicQueries.editors());
  const openFromCatalogue = useOpenEditorsPlaylist();
  const cache = useQueryClient();
  const { replace } = usePlace();
  const playlist =
    shelves.data
      ?.flatMap((shelf) => shelf.playlists)
      .find((candidate) => candidate.id === editorsId) ?? null;
  const opened = useQuery({
    queryKey: ["editorsPlaylistOpened", editorsId],
    queryFn: async () => {
      const playlistId = playlist === null ? null : await openFromCatalogue(playlist);

      if (playlistId !== null) {
        await cache.prefetchQuery(musicQueries.playlist(playlistId));
      }

      return playlistId;
    },
    enabled: playlist !== null,
    staleTime: Infinity,
    retry: false,
  });
  const playlistId = opened.data ?? null;

  useEffect(() => {
    if (playlistId !== null) {
      replace({
        section: "music",
        listen: writeMusicView({ kind: "playlist", id: playlistId }),
      });
    }
  }, [playlistId, replace]);

  const isLost =
    (shelves.isSuccess && playlist === null) ||
    shelves.isError ||
    opened.isError ||
    (opened.isSuccess && opened.data === null);

  if (isLost) {
    return (
      <ErrorState
        title={t("error.music.thatPlaylistCouldNotBeRead")}
        tryingAgain={shelves.isFetching || opened.isFetching}
        onTryAgain={() => {
          void (playlist === null ? shelves.refetch() : opened.refetch());
        }}
      />
    );
  }

  return (
    <CoverWaiting
      names={
        playlistId === null
          ? [`editors:${editorsId}`]
          : [`editors:${editorsId}`, `playlist:${playlistId}`]
      }
      label={playlist?.title ?? t("common.loading")}
      cover={playlist === null ? undefined : <EditorsArtwork playlist={playlist} />}
    />
  );
};

EditorsPlaylistView.displayName = "EditorsPlaylistView";

export { EditorsPlaylistView };
