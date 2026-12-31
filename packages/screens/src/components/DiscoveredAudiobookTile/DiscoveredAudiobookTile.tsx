import {
  Ban as HideIcon,
  BellPlus as FollowIcon,
  EyeOff as NotInterestedIcon,
} from "@keyline-icons/react";
import { ContextMenuRoot } from "@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot";
import { ContextMenuTrigger } from "@ValenceLabs/core/components/ContextMenuTrigger/ContextMenuTrigger";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { RailCardRest } from "@ValenceScreens/components/RailCard/components/RailCardRest/RailCardRest";
import { audibleBookIdOf } from "@ValenceContracts/functions/audibleBookIdOf";
import { useAudiobookWishes } from "@ValenceScreens/books/useAudiobookWishes";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { DiscoveredAudiobookTileProps } from "@ValenceScreens/components/DiscoveredAudiobookTile/DiscoveredAudiobookTile.types";
import { t } from "@ValenceI18n/t";

/**
 * One audiobook found for somebody to listen to next, as a square cover with who wrote it and its
 * place in its series. One already in the library says so and opens there; one still to come out
 * says when; any other opens the page for asking for it, by its Audible id, so the recording asked
 * for is the one shown. Its menu follows its series or author, or
 * stops it, its author, narrator or genre being suggested.
 *
 * @param book - The audiobook.
 * @param today - Today, as a date, for telling what is still to come out.
 * @param onOpen - Told which book in the library to open.
 */
const DiscoveredAudiobookTile = ({ book, today, onOpen }: DiscoveredAudiobookTileProps) => {
  const { go } = usePlace();
  const { isFollowing, follow, hide } = useAudiobookWishes();
  const isComing = book.releaseDate !== null && book.releaseDate > today;
  const place =
    book.series?.position === null || book.series === null
      ? null
      : t("screens.bookRow.bookPosition", { position: book.series.position });
  const narrator = book.narrators[0] ?? null;
  const genre = book.genres[0] ?? null;

  const { series, author } = book;
  const outOn =
    isComing && book.releaseDate !== null
      ? t("common.outOn", {
          date: new Date(book.releaseDate).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        })
      : null;

  return (
    <ContextMenuRoot>
      <ContextMenuTrigger className="block w-full">
        <RailCardRest
          title={book.title}
          subtitle={[author, place].filter((part) => part !== null).join(" · ")}
          shape="square"
          fitsWhole
          {...(book.coverUrl === null ? {} : { imageUrl: book.coverUrl })}
          {...(book.bookId !== null
            ? { badges: [{ label: t("common.inYourLibrary"), tone: "success" as const }] }
            : outOn === null
              ? {}
              : { badges: [{ label: outOn, tone: "quiet" as const }] })}
          isLazy
          onSelect={() => {
            if (book.bookId !== null) {
              onOpen(book.bookId);

              return;
            }

            go({ asking: `book:${audibleBookIdOf(book.key)}` });
          }}
        />
      </ContextMenuTrigger>
      <DropdownPopup>
        {series === null ? null : (
          <DropdownItem
            icon={FollowIcon}
            onClick={() => {
              follow(
                { kind: "series", key: series.key, name: series.name },
                !isFollowing("series", series.key),
              );
            }}
          >
            {isFollowing("series", series.key)
              ? t("screens.audiobookDiscover.stopFollowingName", { name: series.name })
              : t("screens.adminArea.titlePage.seasonList.followName", { name: series.name })}
          </DropdownItem>
        )}
        {author === null ? null : (
          <DropdownItem
            icon={FollowIcon}
            onClick={() => {
              follow({ kind: "author", key: author, name: author }, !isFollowing("author", author));
            }}
          >
            {isFollowing("author", author)
              ? t("screens.audiobookDiscover.stopFollowingName", { name: author })
              : t("screens.adminArea.titlePage.seasonList.followName", { name: author })}
          </DropdownItem>
        )}
        {series === null && author === null ? null : <Separator inset="menu" />}
        <DropdownItem
          icon={NotInterestedIcon}
          onClick={() => {
            hide({ kind: "book", key: book.key, name: book.title }, true);
          }}
        >
          {t("screens.audiobookDiscover.notInterested")}
        </DropdownItem>
        {author === null ? null : (
          <DropdownItem
            icon={HideIcon}
            onClick={() => {
              hide({ kind: "author", key: author, name: author }, true);
            }}
          >
            {t("screens.audiobookDiscover.dontSuggestBooksByName", { name: author })}
          </DropdownItem>
        )}
        {narrator === null ? null : (
          <DropdownItem
            icon={HideIcon}
            onClick={() => {
              hide({ kind: "narrator", key: narrator, name: narrator }, true);
            }}
          >
            {t("screens.audiobookDiscover.dontSuggestBooksReadByName", { name: narrator })}
          </DropdownItem>
        )}
        {genre === null ? null : (
          <DropdownItem
            icon={HideIcon}
            onClick={() => {
              hide({ kind: "genre", key: genre, name: genre }, true);
            }}
          >
            {t("screens.audiobookDiscover.dontSuggestGenre", { genre })}
          </DropdownItem>
        )}
      </DropdownPopup>
    </ContextMenuRoot>
  );
};

DiscoveredAudiobookTile.displayName = "DiscoveredAudiobookTile";

export { DiscoveredAudiobookTile };
