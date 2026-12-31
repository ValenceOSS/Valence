import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { useQuery } from "@tanstack/react-query";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { DiscoveredAudiobookTile } from "@ValenceScreens/components/DiscoveredAudiobookTile/DiscoveredAudiobookTile";
import type { AudiobookShelf } from "@ValenceContracts/schemas/AudiobookDiscovery";
import type { AudiobookDiscoverRowsProps } from "@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows.types";
import { t } from "@ValenceI18n/t";

/**
 * What a shelf of discovered audiobooks is headed: what it holds, and for one about a book, a
 * narrator or an author, which.
 *
 * @param shelf - The shelf.
 * @returns The heading.
 */
const headingOf = ({ kind, about }: AudiobookShelf): string => {
  switch (kind) {
    case "nextInSeries":
      return t("common.nextInYourSeries");
    case "upcoming":
      return t("screens.audiobookDiscover.comingSoonInYourSeries");
    case "becauseYouFinished":
      return t("screens.audiobookDiscover.becauseYouFinished", { title: about ?? "" });
    case "narrator":
      return t("screens.audiobookDiscover.moreReadBy", { name: about ?? "" });
    case "author":
      return t("common.moreFromName", { name: about ?? "" });
    case "similarSeries":
      return t("common.seriesLikeYours");
    case "trending":
      return t("common.popularAudiobooks");
  }
};

/**
 * Rows of audiobooks to listen to next, worked out from what somebody has listened to: the next book
 * in each series they started or follow, those still to come out, books like the ones they finished,
 * series like theirs, more from the narrators and authors they listen to most, and what is popular. Only the kinds asked for are
 * drawn, and nothing where there are none.
 *
 * @param kinds - Which rows to draw, or every row.
 * @param onOpen - Told which book in the library to open.
 */
const AudiobookDiscoverRows = ({ kinds, onOpen }: AudiobookDiscoverRowsProps) => {
  const found = useQuery(bookQueries.discover());
  const today = new Date().toISOString().slice(0, 10);
  const shelves = (found.data?.shelves ?? []).filter(
    (shelf) => kinds === undefined || kinds.includes(shelf.kind),
  );

  if (found.isPending && kinds === undefined) {
    return <Spinner center="area" label={t("screens.audiobookDiscover.findingAudiobooks")} />;
  }

  return (
    <>
      {shelves.map((shelf) => (
        <MusicShelf
          key={`${shelf.kind}:${shelf.about ?? ""}`}
          heading={headingOf(shelf)}
          tiles={shelf.books.map((book) => ({
            key: book.key,
            tile: <DiscoveredAudiobookTile book={book} today={today} onOpen={onOpen} />,
          }))}
        />
      ))}
    </>
  );
};

AudiobookDiscoverRows.displayName = "AudiobookDiscoverRows";

export { AudiobookDiscoverRows };
