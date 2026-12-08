import { useQueries } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { RequestAlbumsDialog } from '@ValenceScreens/components/RequestAlbumsDialog/RequestAlbumsDialog';
import type { MissingAlbum } from '@ValenceContracts/schemas/MissingAlbums';
import { closestAlbum } from './closestAlbum';
import type { MixAlbumsDialogProps } from './MixAlbumsDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Requests the albums a mix's songs come from, for a mix none of whose songs are in the library yet:
 * each album looked for in the catalogue as the dialog opens, and requested together with the
 * others switched on.
 *
 * @param name - The mix's name.
 * @param albums - The albums the mix's songs come from.
 * @param isOpen - Whether it is open.
 * @param onClose - Told it was dismissed, or the albums requested.
 */
const MixAlbumsDialog = ({ name, albums, isOpen, onClose }: MixAlbumsDialogProps) => {
  const searches = useQueries({
    queries: albums.map((album) =>
      requestsQueries.askableSearch(`${album.artist} ${album.album}`, 'album', isOpen),
    ),
  });
  const found: MissingAlbum[] = albums.map((album, at) => {
    const search = searches[at];

    return {
      key: album.key,
      title: album.album,
      artist: album.artist,
      coverUrl: album.coverUrl,
      songCount: album.songCount,
      isMatched: search?.isPending !== true,
      found: search?.data === undefined ? null : closestAlbum(search.data, album.album),
    };
  });

  return (
    <RequestAlbumsDialog
      title={say('common.requestMissingSongs')}
      detail={say('screens.mixAlbumsDialog.noneOfThisMixIsInYourLibrary')}
      name={name}
      albums={found}
      isMatching={found.some((album) => !album.isMatched)}
      failure={null}
      isOpen={isOpen}
      onClose={onClose}
    />
  );
};

MixAlbumsDialog.displayName = 'MixAlbumsDialog';

export { MixAlbumsDialog };
