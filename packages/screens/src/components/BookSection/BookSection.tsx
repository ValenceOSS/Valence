import { cn } from '@ValenceLabs/core/functions/cn';
import { useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotionConfig } from 'motion/react';
import { revealTransition } from '@ValenceLabs/core/animations/revealTransition';
import { revealVariants } from '@ValenceLabs/core/animations/revealVariants';
import { staggerVariants } from '@ValenceLabs/core/animations/staggerVariants';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { BookShelf } from '@ValenceScreens/components/BookShelf/BookShelf';
import { ContinueListening } from '@ValenceScreens/components/ContinueListening/ContinueListening';
import { ContinueReading } from '@ValenceScreens/components/ContinueReading/ContinueReading';
import type { BookSectionProps } from './BookSection.types';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { Book } from '@ValenceContracts/schemas/Book';
import { say } from '@ValenceI18n/say';
import { PageTitle } from '@ValenceScreens/components/PageTitle/PageTitle';

/**
 * Every book there is to read, or every one there is to hear, from all the libraries of books and
 * audiobooks, a shelf for each library; a book with both a written and a recorded edition is on
 * both. What somebody is partway through reading or hearing leads the page, the way a film half
 * watched leads the home page.
 *
 * Choosing a book opens the dialog a film opens: what it is, how far through somebody is, what the
 * household made of it, and the ways to read or hear it, keep it and share it. Its heading is there
 * for anybody reading the page rather than looking at it, since the bar along the top already says
 * where you are.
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
  const open = (book: Book) => {
    goTo({ book: book.id });
  };
  const prefersReducedMotion = useReducedMotionConfig();
  const name =
    keeps === 'heard' ? say('screens.adminArea.cataloguePanel.audiobooks') : say('common.books');

  const Holder = lanes === undefined ? motion.main : motion.div;

  return (
    <Holder
      variants={staggerVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className={cn('flex flex-col gap-6 pt-6 pb-16', lanes ?? 'px-5 sm:px-10')}
    >
      <PageTitle>{name}</PageTitle>

      <motion.section
        variants={revealVariants(prefersReducedMotion)}
        transition={revealTransition(prefersReducedMotion)}
        aria-label={name}
        className="flex flex-col gap-5"
      >
        {keeps === 'heard' ? (
          <div className={cn('empty:hidden', lanes === undefined ? '' : '-mx-[var(--music-lane)]')}>
            <ContinueListening onOpen={open} />
          </div>
        ) : (
          <ContinueReading onOpen={open} />
        )}

        {discover}

        <BookShelf
          keeps={keeps}
          onOpen={open}
          libraryId={place.library}
          {...(mayAdminister
            ? {
                onAddLibrary: () => {
                  void go({ to: '/admin/$panel', params: { panel: 'libraries' } });
                },
              }
            : {})}
        />
      </motion.section>
    </Holder>
  );
};

BookSection.displayName = 'BookSection';

export { BookSection };
