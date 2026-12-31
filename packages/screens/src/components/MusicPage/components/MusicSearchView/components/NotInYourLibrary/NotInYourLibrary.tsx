import { useQuery } from "@tanstack/react-query";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { AskableMusicTile } from "@ValenceScreens/components/RequestsPage/components/AskableMusicTile/AskableMusicTile";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type { MusicCatalogueHit } from "@ValenceContracts/schemas/MediaRequest";
import type { NotInYourLibraryProps } from "@ValenceScreens/components/MusicPage/components/MusicSearchView/components/NotInYourLibrary/NotInYourLibrary.types";
import { t } from "@ValenceI18n/t";

/**
 * A MusicBrainz match as a title that can be asked for, standing as one there is to ask for until
 * the page for asking says otherwise.
 *
 * @param hit - The match.
 * @returns The title.
 */
const titleOf = (hit: MusicCatalogueHit): CatalogueTitle => ({
  kind: hit.kind,
  id: hit.musicBrainzId,
  title: hit.title,
  subtitle: hit.kind === "album" ? hit.artist : hit.disambiguation,
  year: hit.year,
  overview: null,
  posterUrl: hit.coverUrl,
  standing: { status: "askable", mediaId: null, requestId: null, requestState: null },
});

/**
 * The artists and albums a search finds beyond the library, from MusicBrainz, for anybody who may
 * ask for music: anything can be searched for, and pressing it opens the page for asking for it,
 * which says whether it is here after all.
 *
 * @param query - What was searched for.
 */
const NotInYourLibrary = ({ query }: NotInYourLibraryProps) => {
  const { go } = usePlace();
  const kinds = useRequestableKinds();
  const mayAsk = kinds.has("artist") || kinds.has("album");
  const artists = useQuery({ ...requestsQueries.musicCatalogue(query, "artist"), enabled: mayAsk });
  const albums = useQuery({ ...requestsQueries.musicCatalogue(query, "album"), enabled: mayAsk });

  const tilesOf = (hits: readonly MusicCatalogueHit[]) =>
    hits.map((hit) => ({
      key: hit.musicBrainzId,
      tile: (
        <AskableMusicTile
          title={titleOf(hit)}
          onAsk={(asking) => {
            go({ asking });
          }}
        />
      ),
    }));

  if (!mayAsk) {
    return null;
  }

  return (
    <>
      {(artists.data ?? []).length === 0 ? null : (
        <MusicShelf
          heading={t("screens.musicSearchView.artistsToAskFor")}
          tiles={tilesOf(artists.data ?? [])}
        />
      )}

      {(albums.data ?? []).length === 0 ? null : (
        <MusicShelf
          heading={t("screens.musicSearchView.albumsToAskFor")}
          tiles={tilesOf(albums.data ?? [])}
        />
      )}
    </>
  );
};

NotInYourLibrary.displayName = "NotInYourLibrary";

export { NotInYourLibrary };
