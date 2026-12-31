import { useQueries } from "@tanstack/react-query";
import { albumsByTheArtist } from "@ValenceClient/requests/albumsByTheArtist";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { RequestAlbumsDialog } from "@ValenceScreens/components/RequestAlbumsDialog/RequestAlbumsDialog";
import type { MissingAlbum } from "@ValenceContracts/schemas/MissingAlbums";
import { closestAlbum } from "@ValenceScreens/components/MusicPage/components/MixView/components/MixAlbumsDialog/closestAlbum";
import type { MixAlbumsDialogProps } from "@ValenceScreens/components/MusicPage/components/MixView/components/MixAlbumsDialog/MixAlbumsDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Requests the albums a mix's songs come from, for a mix none of whose songs are in the library yet:
 * each album looked for in the catalogue as the dialog opens, and requested together with the
 * others switched on — or, where the server can fetch a song on its own, the songs themselves.
 *
 * @param albums - The albums the mix's songs come from.
 * @param songs - The mix's songs, to ask for one by one where the server can.
 * @param isOpen - Whether it is open.
 * @param onClose - Told it was dismissed, or the albums requested.
 */
const MixAlbumsDialog = ({ albums, songs, isOpen, onClose }: MixAlbumsDialogProps) => {
  const searches = useQueries({
    queries: albums.map((album) =>
      requestsQueries.askableSearch(`${album.artist} ${album.album}`, "album", isOpen),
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
      found:
        search?.data === undefined
          ? null
          : closestAlbum(albumsByTheArtist(search.data, album.artist), album.album),
    };
  });

  return (
    <RequestAlbumsDialog
      title={t("common.requestMissingSongs")}
      detail={t("screens.mixAlbumsDialog.noneOfThisMixIsInYourLibrary")}
      albums={found}
      {...(songs === undefined ? {} : { songs })}
      isMatching={found.some((album) => !album.isMatched)}
      failure={null}
      isOpen={isOpen}
      onClose={onClose}
    />
  );
};

MixAlbumsDialog.displayName = "MixAlbumsDialog";

export { MixAlbumsDialog };
