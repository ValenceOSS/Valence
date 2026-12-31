import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { useDiscoverSearch } from "@ValenceClient/requests/useDiscoverSearch";
import { describeStanding } from "@ValenceClient/requests/describeStanding";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { AskableBookTile } from "@ValenceScreens/components/RequestsPage/components/AskableBookTile/AskableBookTile";
import { CatalogueTile } from "@ValenceScreens/components/RequestsPage/components/CatalogueTile/CatalogueTile";
import { SeeAllButton } from "@ValenceScreens/components/RequestsPage/components/SeeAllButton/SeeAllButton";
import { askingOf } from "@ValenceScreens/requests/askingOf";
import type { CatalogueSearch, CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type {
  DiscoverKind,
  DiscoverResultsProps,
} from "@ValenceScreens/components/RequestsPage/components/DiscoverResults/DiscoverResults.types";
import { t } from "@ValenceI18n/t";

/**
 * What Discover's search found in the catalogues that is not on the server yet, a rail for each
 * kind a library takes requests for — films, shows, artists and books — each title marked with
 * where it stands. Choosing one opens its page, where it can be asked for. The films and shows
 * rails end in the card that opens everything the search found of that kind, where the server can
 * read further than a rail's worth.
 *
 * @param query - What was searched for.
 * @param kinds - Which kinds to show, every one unless said.
 * @param onAsk - Called with the title to open, as its address names it.
 * @param onSeeAll - Called with the kind and the words, to show everything found of that kind.
 */
const DiscoverResults = ({ query, kinds, onAsk, onSeeAll }: DiscoverResultsProps) => {
  const found = useDiscoverSearch(query);
  const readsOn = useServerHas("requests.searchPages") === true;
  const shows = (kind: DiscoverKind) => kinds === undefined || kinds.has(kind);

  /**
   * A rail of films or shows.
   *
   * @param title - What the rail holds.
   * @param titles - The titles.
   * @param searching - The kind and the words, to show everything found of it.
   * @returns The rail, or nothing where it would be empty.
   */
  const posters = (
    title: string,
    titles: readonly CatalogueTitle[],
    searching: CatalogueSearch,
  ) => {
    const openAll =
      onSeeAll === undefined || !readsOn
        ? undefined
        : () => {
            onSeeAll(searching);
          };

    return titles.length === 0 ? null : (
      <Rail
        title={title}
        cards="poster"
        action={openAll === undefined ? undefined : <SeeAllButton of={title} onOpen={openAll} />}
      >
        {titles.map((one) => (
          <CatalogueTile key={`${one.kind}-${one.id}`} title={one} onAsk={onAsk} />
        ))}
      </Rail>
    );
  };

  if (found.isPending && found.count === 0) {
    return <Spinner center="area" label={t("common.readingTheCatalogue")} />;
  }

  if (found.count === 0) {
    return (
      <p
        {...(found.problem === null ? {} : { role: "alert" })}
        className="py-12 text-center text-muted"
      >
        {found.problem ?? t("screens.requestsPage.nothingInTheCataloguesMatches", { query })}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {shows("films") ? posters(t("common.movies"), found.films, { kind: "film", query }) : null}
      {shows("shows") ? posters(t("common.shows"), found.shows, { kind: "series", query }) : null}

      {found.artists.length === 0 || !shows("artists") ? null : (
        <Rail title={t("common.artists")} cards="person">
          {found.artists.map((title) => (
            <MusicTile
              key={title.id}
              title={title.title}
              detail={[title.subtitle, describeStanding(title.standing)?.label ?? null]
                .filter((part) => part !== null)
                .join(" · ")}
              shape="round"
              artwork={
                <MusicArtwork
                  src={title.posterUrl}
                  label={title.title}
                  shape="round"
                  className="w-full"
                />
              }
              onOpen={() => {
                onAsk(askingOf(title));
              }}
            />
          ))}
        </Rail>
      )}

      {found.books.length === 0 || !shows("books") ? null : (
        <Rail title={t("common.books")} cards="poster">
          {found.books.map((title) => (
            <AskableBookTile key={title.id} title={title} onAsk={onAsk} />
          ))}
        </Rail>
      )}
    </div>
  );
};

DiscoverResults.displayName = "DiscoverResults";

export { DiscoverResults };
