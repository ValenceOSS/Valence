import { useQuery } from '@tanstack/react-query';
import { InfoHeading } from '@ValenceUI/InfoHeading';
import { InfoRow } from '@ValenceUI/InfoRow';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import type { BookFactsProps } from './BookFacts.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * What a book or audiobook library knows of the book a file is, or is a part of: who wrote it and
 * who reads it, the series it is in and where, the year, the file's format and how many chapters it
 * runs to. Says nothing until the book has arrived.
 *
 * @param bookId - The book.
 * @param fileName - The file chosen, whose extension is the format.
 */
const BookFacts = ({ bookId, fileName }: BookFactsProps) => {
  const read = useQuery(bookQueries.one(bookId));
  const book = read.data?.book;

  if (book === undefined) {
    return null;
  }

  const format = fileName.includes('.') ? (fileName.split('.').at(-1) ?? '').toUpperCase() : null;
  const narrators = book.narrators ?? [];

  return (
    <section className="flex flex-col">
      <InfoHeading>
        {book.layout === 'audio' ? say('common.audiobook') : say('common.book')}
      </InfoHeading>
      {book.authors === null || book.authors.length === 0 ? null : (
        <InfoRow label={say('screens.bookLibrary.author')}>{book.authors.join(', ')}</InfoRow>
      )}
      {narrators.length === 0 ? null : (
        <InfoRow label={say('screens.adminArea.fileStreams.narrator')}>
          {narrators.join(', ')}
        </InfoRow>
      )}
      {book.series === null || book.series === undefined ? null : (
        <InfoRow label={say('common.series')}>
          {book.series.position === null
            ? book.series.name
            : say('screens.adminArea.fileStreams.seriesAndPosition', {
                series: book.series.name,
                position: book.series.position.toString(),
              })}
        </InfoRow>
      )}
      {book.year === null ? null : (
        <InfoRow label={say('common.year')}>{book.year.toString()}</InfoRow>
      )}
      {format === null ? null : (
        <InfoRow label={say('screens.adminArea.webhookFields.shape')}>{format}</InfoRow>
      )}
      {book.chapterCount === 0 ? null : (
        <InfoRow label={say('common.chapters')}>
          {sayCount('common.count.chapters', book.chapterCount)}
        </InfoRow>
      )}
    </section>
  );
};

BookFacts.displayName = 'BookFacts';

export { BookFacts };
