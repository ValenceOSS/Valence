import { AuthorAbout } from "@ValenceScreens/components/BookAboutSections/components/AuthorAbout/AuthorAbout";
import { CatalogueBookRow } from "@ValenceScreens/components/BookAboutSections/components/CatalogueBookRow/CatalogueBookRow";
import type { BookAboutSectionsProps } from "@ValenceScreens/components/BookAboutSections/BookAboutSections.types";
import { t } from "@ValenceI18n/t";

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
      heading={t("screens.bookDialog.moreByName", { name: known.author?.name ?? author ?? "" })}
      titles={known.byAuthor}
      onOpenBook={onOpenBook}
      {...(onAsk === undefined ? {} : { onAsk })}
    />

    <CatalogueBookRow
      heading={t("screens.bookDialog.booksLikeThis")}
      titles={known.alike}
      isByOthers
      onOpenBook={onOpenBook}
      {...(onAsk === undefined ? {} : { onAsk })}
    />

    <p className="text-xs text-muted">
      {known.source === "audible"
        ? t("screens.bookDialog.fromAudible")
        : known.source === "hardcover"
          ? t("screens.bookDialog.fromHardcover")
          : t("screens.bookDialog.fromOpenLibrary")}
    </p>
  </>
);

BookAboutSections.displayName = "BookAboutSections";

export { BookAboutSections };
