import { AuthorAbout } from './components/AuthorAbout/AuthorAbout';
import { CatalogueBookRow } from './components/CatalogueBookRow/CatalogueBookRow';
import type { BookAboutSectionsProps } from './BookAboutSections.types';
import { say } from '@ValenceI18n/say';

/**
 * What is known of a book beyond its own description, in a dialog about it: who wrote it, their
 * other books, books like it, and which catalogue said so.
 *
 * @param known - What the catalogues know of the book.
 * @param author - Who wrote it as the book itself says, named where the catalogue does not.
 * @param onOpenBook - Told to open a book the library holds.
 * @param onAsk - Told to open a book to ask for, as its address names it, and left out for whoever
 *   may not request.
 */
const BookAboutSections = ({ known, author, onOpenBook, onAsk }: BookAboutSectionsProps) => (
  <>
    {known.author === null ? null : <AuthorAbout author={known.author} />}

    <CatalogueBookRow
      heading={say('screens.bookDialog.moreByName', { name: known.author?.name ?? author ?? '' })}
      titles={known.byAuthor}
      onOpenBook={onOpenBook}
      {...(onAsk === undefined ? {} : { onAsk })}
    />

    <CatalogueBookRow
      heading={say('screens.bookDialog.booksLikeThis')}
      titles={known.alike}
      isByOthers
      onOpenBook={onOpenBook}
      {...(onAsk === undefined ? {} : { onAsk })}
    />

    <p className="text-xs text-text-muted">
      {known.source === 'audible'
        ? say('screens.bookDialog.fromAudible')
        : known.source === 'hardcover'
          ? say('screens.bookDialog.fromHardcover')
          : say('screens.bookDialog.fromOpenLibrary')}
    </p>
  </>
);

BookAboutSections.displayName = 'BookAboutSections';

export { BookAboutSections };
