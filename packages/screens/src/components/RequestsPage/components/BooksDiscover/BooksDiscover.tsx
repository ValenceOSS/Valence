import { useDeferredValue, useState } from "react";
import { saidByTheServer } from "@ValenceClient/query/saidByTheServer";
import { useQuery } from "@tanstack/react-query";
import { BookOpen as BookOpenIcon, Search as SearchIcon } from "@keyline-icons/react";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { isBookRequest } from "@ValenceContracts/functions/isBookRequest";
import { AskableBookTile } from "@ValenceScreens/components/RequestsPage/components/AskableBookTile/AskableBookTile";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type { BooksDiscoverProps } from "@ValenceScreens/components/RequestsPage/components/BooksDiscover/BooksDiscover.types";
import { t } from "@ValenceI18n/t";

/**
 * Everything to read there is to ask for, laid out as on the pages for films, shows and music: a
 * search for a book by its title or its author, and beneath it — while nothing is typed — what is
 * being read most and the best known of a few subjects, each as a heading over a grid.
 *
 * @param onAsk - Told what was chosen, in the form the address knows it by.
 */
const BooksDiscover = ({ onAsk }: BooksDiscoverProps) => {
  const [typed, setTyped] = useState("");
  const query = useDeferredValue(typed.trim());
  const discovered = useQuery(requestsQueries.discover());
  const found = useQuery(requestsQueries.askableSearch(query, "book"));

  const grid = (titles: readonly CatalogueTitle[], label: string) => (
    <ul
      aria-label={label}
      className="grid list-none grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
    >
      {titles.map((title) => (
        <li key={title.id}>
          <AskableBookTile title={title} onAsk={onAsk} />
        </li>
      ))}
    </ul>
  );

  const search = (
    <Input
      aria-label={t("common.searchForABook")}
      type="search"
      icon={SearchIcon}
      value={typed}
      onValueChange={setTyped}
      placeholder={t("screens.requestsPage.booksDiscover.searchForABookOrAn")}
      className="max-w-md"
    />
  );

  if (query !== "") {
    return (
      <div className="flex flex-col gap-6">
        {search}

        {found.isError ? (
          <ErrorState
            size="section"
            title={t("screens.requestsPage.booksDiscover.theBooksCouldNotBeRead")}
            detail={saidByTheServer(found.error) ?? undefined}
            tryingAgain={found.isFetching}
            onTryAgain={() => {
              void found.refetch();
            }}
          />
        ) : found.data === undefined ? (
          <Spinner
            center="area"
            label={t("screens.requestsPage.booksDiscover.searchingForBooks")}
          />
        ) : found.data.length === 0 ? (
          <ErrorState
            quiet
            size="section"
            icon={BookOpenIcon}
            title={t("screens.requestsPage.booksDiscover.noBooksFound")}
            detail={t("screens.requestsPage.booksDiscover.tryTheTitleOrTheAuthor")}
          />
        ) : (
          grid(found.data, t("screens.requestsPage.booksDiscover.booksFound"))
        )}
      </div>
    );
  }

  if (discovered.isError) {
    return (
      <ErrorState
        size="section"
        title={t("screens.requestsPage.booksDiscover.whatBooksThereAreToAskCouldNotBeRead")}
        tryingAgain={discovered.isFetching}
        onTryAgain={() => {
          void discovered.refetch();
        }}
      />
    );
  }

  if (discovered.data === undefined) {
    return (
      <Spinner
        center="page"
        label={t("screens.requestsPage.booksDiscover.readingWhatBooksThereAreTo")}
      />
    );
  }

  const shelves = discovered.data.shelves.filter(
    (shelf) => shelf.titles.length > 0 && shelf.titles.every((title) => isBookRequest(title.kind)),
  );

  return (
    <div className="flex flex-col gap-10">
      {search}

      {shelves.length === 0 ? (
        <ErrorState
          quiet
          size="section"
          icon={BookOpenIcon}
          title={t("screens.requestsPage.booksDiscover.noBooksToAskFor")}
          detail={t("screens.requestsPage.booksDiscover.openLibraryCouldNotBeReached")}
        />
      ) : (
        shelves.map((shelf) => (
          <section key={shelf.id} aria-label={shelf.title} className="flex flex-col gap-4">
            <h2 className="text-2xl font-semibold tracking-tight text-text">{shelf.title}</h2>

            {grid(shelf.titles, shelf.title)}
          </section>
        ))
      )}
    </div>
  );
};

BooksDiscover.displayName = "BooksDiscover";

export { BooksDiscover };
