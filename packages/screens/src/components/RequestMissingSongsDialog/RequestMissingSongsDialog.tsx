import { useQuery } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { RequestAlbumsDialog } from '@ValenceScreens/components/RequestAlbumsDialog/RequestAlbumsDialog';
import type { RequestMissingSongsDialogProps } from './RequestMissingSongsDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Requests the albums a playlist's missing songs are on, all at once: each album once, found by
 * the server as the dialog opens and switched on where it can be asked for, beside what stands in the
 * way of any that cannot — in the library already, requested already, or not found. The server
 * goes on looking if the dialog is closed, so nobody need wait on it, and nothing can be requested
 * until every album has been looked for. Switch off any not wanted; requesting asks once which quality
 * to look for, where there is a choice, and asks for every album switched on at it, by the same rules as
 * asking for one.
 *
 * @param playlistId - The playlist.
 * @param name - The playlist's name.
 * @param isOpen - Whether it is showing.
 * @param onClose - Told it was dismissed, or the albums requested.
 */
const RequestMissingSongsDialog = ({
  playlistId,
  name,
  isOpen,
  onClose,
}: RequestMissingSongsDialogProps) => {
  const matching = useQuery(requestsQueries.missingAlbums(playlistId, isOpen));

  return (
    <RequestAlbumsDialog
      title={say('common.requestMissingSongs')}
      detail={say('common.requestsTheAlbumsTheMissingSongsAreOn')}
      name={name}
      albums={matching.data?.albums}
      isMatching={matching.data?.isMatching !== false}
      failure={
        matching.isError
          ? {
              said: say('common.theMissingAlbumsCouldNotBeFound'),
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

RequestMissingSongsDialog.displayName = 'RequestMissingSongsDialog';

export { RequestMissingSongsDialog };
