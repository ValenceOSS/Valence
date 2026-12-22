import { BookOpen } from '@keyline-icons/react-native';
import { useQuery } from '@tanstack/react-query';
import { useAudiobookCoverShape } from '@ValenceClient/books/useAudiobookCoverShape';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { isToHear } from '@ValenceClient/books/isToHear';
import { placeInSeries } from '@ValenceClient/books/placeInSeries';
import { stillListening } from '@ValenceClient/books/stillListening';
import { useEveryBook } from '@ValenceClient/books/useEveryBook';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { AMusicTile } from '@ValenceMobile/components/AMusicTile/AMusicTile';
import { AShelf } from '@ValenceMobile/components/AShelf/AShelf';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Words } from '@ValenceMobile/components/Words/Words';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type {
  AudiobookShelf,
  DiscoveredAudiobook,
} from '@ValenceContracts/schemas/AudiobookDiscovery';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { PartOfAudio } from '@ValenceMobile/music/PartOfAudio';
import { say } from '@ValenceI18n/say';

/**
 * What a shelf of discovered audiobooks is headed: what it holds, and for one about a book, a
 * narrator or an author, which.
 *
 * @param shelf - The shelf.
 * @returns The heading.
 */
const headingOf = ({ kind, about }: AudiobookShelf): string => {
  const name = about ?? '';

  return kind === 'nextInSeries'
    ? say('common.nextInYourSeries')
    : kind === 'upcoming'
      ? say('server.catalogue.discoverShelves.comingSoon')
      : kind === 'becauseYouFinished'
        ? say('common.becauseYouFinishedName', { name })
        : kind === 'narrator'
          ? say('common.readByName', { name })
          : kind === 'author'
            ? say('common.moreFromName', { name })
            : kind === 'similarSeries'
              ? say('common.seriesLikeYours')
              : say('common.popularAudiobooks');
};

/**
 * The audiobooks part of the audio tab: the books somebody is partway through, then what to listen
 * to next — the next in their series, what is coming, books like those they finished, series like
 * theirs and more from the narrators and authors they like, a book not in the library opening the
 * page for asking for it — as shelves, above every audiobook on the server as tiles for the page to
 * lay out and draw only as they come near. Their covers are a book's shape where every audiobook
 * library says so, and square otherwise.
 *
 * @param onBook - Told to open an audiobook.
 * @param onAsk - Told to ask for a book the library does not have.
 * @param isWanted - Whether it is the part showing, so the others read nothing until they are.
 * @returns What it draws above its tiles, and the tiles.
 */
const useAudiobooksPart = (
  onBook: (bookId: string) => void,
  onAsk: (about: 'album' | 'book', id: string) => void,
  isWanted: boolean,
): PartOfAudio => {
  const colours = useTheColours();
  const listening = useQuery(bookQueries.listening());
  const discovered = useQuery({ ...bookQueries.discover(), enabled: isWanted });
  const every = useEveryBook();
  const books = stillListening(listening.data ?? []);
  const heard = every.books.filter(isToHear);
  const isTall = useAudiobookCoverShape(heard) === 'poster';

  const aBook = (book: Book, detail: string | null, side?: number) => (
    <AMusicTile
      {...(side === undefined ? {} : { side })}
      isTall={isTall}
      title={book.title}
      detail={detail}
      artwork={book.hasCover ? onThisServer(bookCoverUrl(book.id)) : null}
      standIn={BookOpen}
      corner={placeInSeries(book)}
      onPress={() => {
        onBook(book.id);
      }}
    />
  );

  const aDiscovered = (book: DiscoveredAudiobook) => {
    const { bookId, openLibraryId } = book;

    return (
      <AMusicTile
        isTall={isTall}
        title={book.title}
        detail={book.author}
        artwork={book.coverUrl}
        standIn={BookOpen}
        onPress={() => {
          if (bookId !== null) {
            onBook(bookId);
          } else if (openLibraryId !== null) {
            onAsk('book', openLibraryId.toString());
          }
        }}
      />
    );
  };

  return {
    above: (
      <>
        {books.length === 0 ? null : (
          <AShelf
            title={say('common.continueListening')}
            items={books}
            keyOf={({ book }) => book.id}
            drawn={({ book, detail }) => aBook(book, detail)}
          />
        )}

        {discovered.isPending ? <ASpinner colour={colours.textMuted} /> : null}

        {(discovered.data?.shelves ?? []).map((shelf) => (
          <AShelf
            key={`${shelf.kind}:${shelf.about ?? ''}`}
            title={headingOf(shelf)}
            items={shelf.books}
            keyOf={(book) => book.key}
            drawn={aDiscovered}
          />
        ))}

        {heard.length === 0 ? null : (
          <Words size="heading">{say('phone.audio.everyAudiobook')}</Words>
        )}
      </>
    ),
    tiles: heard.map((book) => ({
      key: book.id,
      draw: (side) => aBook(book, book.authors?.join(', ') ?? null, side),
    })),
  };
};

export { useAudiobooksPart };
