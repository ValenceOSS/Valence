import { GalleryVerticalEnd as GalleryVerticalEndIcon } from "@keyline-icons/react";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { BookLibrary } from "@ValenceScreens/components/BookLibrary/BookLibrary";
import { NotOnAKidsProfile } from "@ValenceScreens/components/NotOnAKidsProfile/NotOnAKidsProfile";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { useShelvedBooks } from "@ValenceScreens/books/useShelvedBooks";
import type { BookShelfProps } from "@ValenceScreens/components/BookShelf/BookShelf.types";
import { t } from "@ValenceI18n/t";

/**
 * Everything there is to read, a shelf at a time.
 *
 * One rail per library rather than one rail for everything, because a household that keeps its manga
 * and its novels apart did that on purpose and a single shelf would undo it.
 *
 * Given one library to keep to, it shows that shelf alone, so the navigation bar's choice of library
 * narrows the page; a library that is not a books library is ignored rather than leaving nothing.
 * A kids' profile that no books library has been allowed is told calmly that books are not on it,
 * rather than asked to fetch an administrator.
 *
 * @param onOpen - Told which book somebody wants to read.
 * @param libraryId - One library to keep the page to, or nothing for every one.
 * @param keeps - Whether the shelves hold the books there are to read or the ones to hear; a book
 *   with both is on each.
 * @param arrangement - The page's choices of order, filters, stage and card size, which every shelf
 *   follows.
 */
const BookShelf = ({
  onOpen,
  onAddLibrary,
  libraryId = null,
  keeps = "read",
  arrangement,
}: BookShelfProps) => {
  const { isKnown, shelves, books, filled, isCounting } = useShelvedBooks(libraryId, keeps);
  const drawn = isCounting ? shelves : filled;
  const isKids = useIsWatchingKids();
  const hasNothingOnAnyShelf = shelves.length > 0 && !isCounting && books.length === 0;

  if (isKnown && shelves.length === 0 && isKids) {
    return <NotOnAKidsProfile />;
  }

  if (isKnown && shelves.length === 0) {
    return (
      <EmptyState
        size="page"
        icon={GalleryVerticalEndIcon}
        title={
          keeps === "heard"
            ? t("screens.bookShelf.noAudiobookLibrariesYet")
            : t("screens.bookShelf.noBookLibrariesYet")
        }
        detail={
          onAddLibrary === undefined
            ? t("common.askTheServerAdminToAdd")
            : t("common.addOneToGetStarted")
        }
        {...(onAddLibrary === undefined
          ? {}
          : {
              action: { label: t("common.addALibrary"), onPress: onAddLibrary },
            })}
      />
    );
  }

  if (hasNothingOnAnyShelf) {
    return (
      <EmptyState
        size="page"
        icon={GalleryVerticalEndIcon}
        title={
          keeps === "heard"
            ? t("screens.bookShelf.nothingToHearYet")
            : t("screens.bookShelf.nothingToReadYet")
        }
        detail={
          onAddLibrary === undefined
            ? t("common.askTheServerAdminToScan")
            : t("common.scanItOrAddFilesTo")
        }
        {...(onAddLibrary === undefined
          ? {}
          : {
              action: { label: t("common.scanIt"), onPress: onAddLibrary },
            })}
      />
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {drawn.map((library) => (
        <BookLibrary
          key={library.id}
          libraryId={library.id}
          title={library.name}
          {...(drawn.length > 1 ? { heading: library.name } : {})}
          keeps={keeps}
          arrangement={arrangement}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
};

BookShelf.displayName = "BookShelf";

export { BookShelf };
