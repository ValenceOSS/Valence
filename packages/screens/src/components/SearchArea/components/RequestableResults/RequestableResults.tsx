import { useDiscoverSearch } from "@ValenceClient/requests/useDiscoverSearch";
import { cn } from "@ValenceLabs/core/functions/cn";
import { SearchSkeletons } from "@ValenceScreens/components/SearchArea/components/SearchSkeletons/SearchSkeletons";
import { DiscoverResults } from "@ValenceScreens/components/RequestsPage/components/DiscoverResults/DiscoverResults";
import type { RequestableResultsProps } from "@ValenceScreens/components/SearchArea/components/RequestableResults/RequestableResults.types";
import { t } from "@ValenceI18n/t";

const EVERY_KIND = ["films", "shows", "artists", "books"] as const;

/**
 * What the catalogues found for a search that is not in the library yet, beneath what the library
 * found, so one search answers both "do I have it" and "can I get it". While the catalogues are
 * still being searched it holds the shape of each kind yet to come; once they answer with nothing of the
 * kinds being looked for, it draws nothing, so a search with nothing to ask for does not grow an
 * empty heading.
 *
 * @param query - What was searched for.
 * @param kinds - Which kinds to show, every one unless said.
 * @param onAsk - Called with the title to open, as its address names it.
 * @param onSeeAll - Called with the kind and the words, to show everything found of that kind.
 * @param className - Extra classes for the caller's own layout.
 */
const RequestableResults = ({
  query,
  kinds,
  onAsk,
  onSeeAll,
  className,
}: RequestableResultsProps) => {
  const found = useDiscoverSearch(query);
  const has = (kind: "films" | "shows" | "artists" | "books") =>
    (kinds === undefined || kinds.has(kind)) && found[kind].length > 0;

  const coming = found.isPending
    ? EVERY_KIND.filter((kind) => (kinds === undefined || kinds.has(kind)) && !has(kind))
    : [];
  const isEmpty = EVERY_KIND.every((kind) => !has(kind));

  if (isEmpty && coming.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={t("common.whatThereIsToAskFor")}
      className={cn("flex flex-col gap-6 border-t border-line pt-8", className)}
    >
      <h2 className="font-display text-2xl font-medium tracking-tight text-text">
        {t("common.whatThereIsToAskFor")}
      </h2>

      {isEmpty ? null : (
        <DiscoverResults
          query={query}
          onAsk={onAsk}
          {...(kinds === undefined ? {} : { kinds })}
          {...(onSeeAll === undefined ? {} : { onSeeAll })}
        />
      )}

      {coming.length === 0 ? null : (
        <SearchSkeletons kinds={coming} titles={{ films: t("common.movies") }} />
      )}
    </section>
  );
};

RequestableResults.displayName = "RequestableResults";

export { RequestableResults };
