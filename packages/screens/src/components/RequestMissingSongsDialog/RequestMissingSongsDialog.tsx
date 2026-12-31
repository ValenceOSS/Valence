import { useQuery } from "@tanstack/react-query";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { RequestAlbumsDialog } from "@ValenceScreens/components/RequestAlbumsDialog/RequestAlbumsDialog";
import type { RequestMissingSongsDialogProps } from "@ValenceScreens/components/RequestMissingSongsDialog/RequestMissingSongsDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Requests the albums a playlist's missing songs are on, all at once: each album once, found by
 * the server as the dialog opens and switched on where it can be asked for, beside what stands in the
 * way of any that cannot — in the library already, requested already, or not found. The server
 * goes on looking if the dialog is closed, so nobody need wait on it, and nothing can be requested
 * until every album has been looked for. Switch off any not wanted; requesting asks for every album
 * switched on, at the server's quality for music, by the same rules as asking for one. Where the
 * server can fetch a song on its own, the songs themselves are offered first.
 *
 * @param playlistId - The playlist.
 * @param songs - Its missing songs, to ask for one by one where the server can.
 * @param isOpen - Whether it is showing.
 * @param onClose - Told it was dismissed, or the albums requested.
 */
const RequestMissingSongsDialog = ({
  playlistId,
  songs,
  isOpen,
  onClose,
}: RequestMissingSongsDialogProps) => {
  const matching = useQuery(requestsQueries.missingAlbums(playlistId, isOpen));

  return (
    <RequestAlbumsDialog
      title={t("common.requestMissingSongs")}
      detail={t("common.requestsTheAlbumsTheMissingSongsAreOn")}
      albums={matching.data?.albums}
      {...(songs === undefined ? {} : { songs })}
      isMatching={matching.data?.isMatching !== false}
      failure={
        matching.isError
          ? {
              said: t("common.theMissingAlbumsCouldNotBeFound"),
              isTryingAgain: matching.isFetching,
              onTryAgain: () => {
                void matching.refetch();
              },
            }
          : null
      }
      isOpen={isOpen}
      onClose={onClose}
    />
  );
};

RequestMissingSongsDialog.displayName = "RequestMissingSongsDialog";

export { RequestMissingSongsDialog };
