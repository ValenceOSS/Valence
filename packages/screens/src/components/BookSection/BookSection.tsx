import { useState } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { Rise } from "@ValenceLabs/core/components/Rise/Rise";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { BookShelf } from "@ValenceScreens/components/BookShelf/BookShelf";
import { ContinueListening } from "@ValenceScreens/components/ContinueListening/ContinueListening";
import { ContinueReading } from "@ValenceScreens/components/ContinueReading/ContinueReading";
import { PageCard } from "@ValenceScreens/components/PageCard/PageCard";
import { BookArrangeBar } from "@ValenceScreens/components/BookSection/components/BookArrangeBar/BookArrangeBar";
import { useShelvedBooks } from "@ValenceScreens/books/useShelvedBooks";
import { readGridSize } from "@ValenceScreens/library/gridSizePreference";
import type { BookArrangement } from "@ValenceScreens/books/BookArrangement";
import type { BookSectionProps } from "@ValenceScreens/components/BookSection/BookSection.types";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { Book } from "@ValenceContracts/schemas/Book";
import { t } from "@ValenceI18n/t";
import { PageTitle } from "@ValenceScreens/components/PageTitle/PageTitle";

/**
 * Every book there is to read, or every one there is to hear, from all the libraries of books and
 * audiobooks, a shelf for each library; a book with both a written and a recorded edition is on
 * both. What somebody is partway through reading or hearing leads the page, the way a film half
 * watched leads the home page.
 *
 * As a page of its own it is laid out the way the films page is: a card whose heading holds the
 * page's name and, beneath it, the filters, the order and the size of the covers, which every
 * shelf follows. Drawn inside another page, which already says where it is, it goes without the
 * name and the same choices sit above the shelves instead.
 *
 * Choosing a book opens the dialog a film opens: what it is, how far through somebody is, what the
 * household made of it, and the ways to read or hear it, keep it and share it.
 *
 * @param discover - Anything to show between what somebody is partway through and the library.
 * @param keeps - Whether this is the page of books to read or of books to hear.
 * @param lanes - The room either side, where it is drawn inside another page rather than as a page
 *   of its own, which it then fits into instead of being a page's main part.
 */
const BookSection = ({ keeps, lanes, discover }: BookSectionProps) => {
  const go = useNavigate();
  const { place, go: goTo } = usePlace();
  const { mayAdminister } = useWhatIMayDo();
  const [arrangement, setArrangement] = useState<BookArrangement>(() => ({
    sort: "title",
    chosen: new Set(),
    status: null,
    size: readGridSize(),
  }));
  const { books } = useShelvedBooks(place.library, keeps);
  const open = (book: Book) => {
    goTo({ book: book.id });
  };
  const prefersReducedMotion = useReducedMotionConfig();
  const name =
    keeps === "heard" ? t("screens.adminArea.cataloguePanel.audiobooks") : t("common.books");

  const bar =
    books.length === 0 ? null : (
      <BookArrangeBar
        name={name}
        books={books}
        keeps={keeps}
        arrangement={arrangement}
        onArrange={setArrangement}
      />
    );

  const shelf = (
    <BookShelf
      keeps={keeps}
      onOpen={open}
      libraryId={place.library}
      arrangement={arrangement}
      {...(mayAdminister
        ? {
            onAddLibrary: () => {
              void go({ to: "/admin/$panel", params: { panel: "libraries" } });
            },
          }
        : {})}
    />
  );

  if (lanes === undefined) {
    return (
      <PageCard
        header={
          <>
            <div className="flex min-h-10 flex-wrap items-center gap-3">
              <PageTitle className="me-auto font-display text-4xl font-medium">{name}</PageTitle>
            </div>

            {bar}
          </>
        }
      >
        <div className="flex flex-col gap-8 px-(--rail-lane)">
          {keeps === "heard" ? (
            <div className="-mx-[var(--rail-lane)] empty:hidden">
              <ContinueListening onOpen={open} />
            </div>
          ) : (
            <div className="-mx-[var(--rail-lane)] empty:hidden">
              <ContinueReading onOpen={open} />
            </div>
          )}

          {discover}

          <Rise step={1}>{shelf}</Rise>
        </div>
      </PageCard>
    );
  }

  return (
    <motion.div
      variants={staggerVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className={cn("flex flex-col gap-6 pt-6 pb-16", lanes)}
    >
      <motion.section
        variants={revealVariants(prefersReducedMotion)}
        transition={revealTransition(prefersReducedMotion)}
        aria-label={name}
        className="flex flex-col gap-5"
      >
        {keeps === "heard" ? (
          <div className="-mx-[var(--music-lane)] empty:hidden">
            <ContinueListening onOpen={open} />
          </div>
        ) : (
          <ContinueReading onOpen={open} />
        )}

        {discover}

        <div className="flex flex-col gap-4 [--rail-lane:var(--music-lane)]">
          {bar === null ? null : <header className="flex flex-col gap-3">{bar}</header>}

          {shelf}
        </div>
      </motion.section>
    </motion.div>
  );
};

BookSection.displayName = "BookSection";

export { BookSection };
