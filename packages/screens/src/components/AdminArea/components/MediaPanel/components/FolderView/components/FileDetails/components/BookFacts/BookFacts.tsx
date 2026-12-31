import { useQuery } from "@tanstack/react-query";
import { ListHeading } from "@ValenceLabs/core/components/ListHeading/ListHeading";
import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import type { BookFactsProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/components/BookFacts/BookFacts.types";
import { t } from "@ValenceI18n/t";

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

  const format = fileName.includes(".") ? (fileName.split(".").at(-1) ?? "").toUpperCase() : null;
  const narrators = book.narrators ?? [];

  return (
    <section className="flex flex-col">
      <ListHeading>
        {book.layout === "audio" ? t("common.audiobook") : t("common.book")}
      </ListHeading>
      {book.authors === null || book.authors.length === 0 ? null : (
        <ListFact label={t("screens.bookLibrary.author")}>{book.authors.join(", ")}</ListFact>
      )}
      {narrators.length === 0 ? null : (
        <ListFact label={t("screens.adminArea.fileStreams.narrator")}>
          {narrators.join(", ")}
        </ListFact>
      )}
      {book.series === null || book.series === undefined ? null : (
        <ListFact label={t("common.series")}>
          {book.series.position === null
            ? book.series.name
            : t("screens.adminArea.fileStreams.seriesAndPosition", {
                series: book.series.name,
                position: book.series.position.toString(),
              })}
        </ListFact>
      )}
      {book.year === null ? null : (
        <ListFact label={t("common.year")}>{book.year.toString()}</ListFact>
      )}
      {format === null ? null : (
        <ListFact label={t("screens.adminArea.webhookFields.shape")}>{format}</ListFact>
      )}
      {book.chapterCount === 0 ? null : (
        <ListFact label={t("common.chapters")}>
          {t("common.count.chapters", { count: book.chapterCount })}
        </ListFact>
      )}
    </section>
  );
};

BookFacts.displayName = "BookFacts";

export { BookFacts };
