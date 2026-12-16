import { useQueries, useQuery } from '@tanstack/react-query';
import { GalleryVerticalEnd as GalleryVerticalEndIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { NothingHere } from '@ValenceUI/NothingHere';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { BookLibrary } from '@ValenceScreens/components/BookLibrary/BookLibrary';
import { NotOnAKidsProfile } from '@ValenceScreens/components/NotOnAKidsProfile/NotOnAKidsProfile';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { librariesChosen } from '@ValenceClient/library/librariesChosen';
import type { BookShelfProps } from './BookShelf.types';
import { say } from '@ValenceI18n/say';
import { isBookKind } from '@ValenceContracts/functions/isBookKind';
import { isToHear } from '@ValenceClient/books/isToHear';
import { isToRead } from '@ValenceClient/books/isToRead';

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
 */
const BookShelf = ({ onOpen, onAddLibrary, libraryId = null, keeps = 'read' }: BookShelfProps) => {
  const asked = useQuery(libraryQueries.all());
  const isKids = useIsWatchingKids();
  const isKept = keeps === 'heard' ? isToHear : isToRead;
  const every = (asked.data ?? []).filter((library) => isBookKind(library.kind));
  const shelves = librariesChosen(every, libraryId);

  const onEachShelf = useQueries({
    queries: shelves.map((library) => bookQueries.inLibrary(library.id)),
  });

  const isCounting = onEachShelf.some((shelf) => shelf.data === undefined && !shelf.isError);
  const hasNothingOnAnyShelf =
    shelves.length > 0 &&
    !isCounting &&
    onEachShelf.every((shelf) => !(shelf.data ?? []).some(isKept));

  if (asked.data !== undefined && shelves.length === 0 && isKids) {
    return <NotOnAKidsProfile />;
  }

  if (asked.data !== undefined && shelves.length === 0) {
    return (
      <NothingHere
        of={GalleryVerticalEndIcon}
        title={
          keeps === 'heard'
            ? say('screens.bookShelf.noAudiobookLibrariesYet')
            : say('screens.bookShelf.noBookLibrariesYet')
        }
        detail={
          onAddLibrary === undefined
            ? say('common.askTheServerAdminToAdd')
            : say('common.addOneToGetStarted')
        }
        {...(onAddLibrary === undefined
          ? {}
          : {
              action: (
                <Button variant="glossy" onClick={onAddLibrary}>
                  {say('common.addALibrary')}
                </Button>
              ),
            })}
      />
    );
  }

  if (hasNothingOnAnyShelf) {
    return (
      <NothingHere
        of={GalleryVerticalEndIcon}
        title={
          keeps === 'heard'
            ? say('screens.bookShelf.nothingToHearYet')
            : say('screens.bookShelf.nothingToReadYet')
        }
        detail={
          onAddLibrary === undefined
            ? say('common.askTheServerAdminToScan')
            : say('common.scanItOrAddFilesTo')
        }
        {...(onAddLibrary === undefined
          ? {}
          : {
              action: (
                <Button variant="glossy" onClick={onAddLibrary}>
                  {say('common.scanIt')}
                </Button>
              ),
            })}
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {shelves.map((library) => (
        <BookLibrary
          key={library.id}
          libraryId={library.id}
          title={library.name}
          {...(shelves.length > 1 ? { heading: library.name } : {})}
          keeps={keeps}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
};

BookShelf.displayName = 'BookShelf';

export { BookShelf };
