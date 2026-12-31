import { chaptersOf } from "@ValenceClient/books/createAudiobookPlayer";
import { startAtChapter } from "@ValenceClient/books/startAtChapter";
import { AChapterLine } from "@ValenceMobile/components/AChapterLine/AChapterLine";
import { thePhonesAudiobookPlayer } from "@ValenceMobile/books/thePhonesAudiobookPlayer";
import { useTheBook } from "@ValenceMobile/hooks/useTheBook";
import { t } from "@ValenceI18n/t";
import type { TheChaptersToHearProps } from "@ValenceMobile/components/ABook/components/TheChaptersToHear/TheChaptersToHear.types";

/**
 * The chapters of an audiobook on its page, each with its number, name and length. Where the
 * listener has got to lights the chapter they are in, with how far into it they are and how long
 * is left of it, and dims those already heard: followed live while the book is the one playing,
 * and otherwise taken from the place they last stopped. Pressing one starts the book there.
 *
 * @param book - The book.
 * @param tracks - The tracks it is heard by.
 * @param saved - Where the listener last stopped, when they have started it.
 * @param onListen - Told the book was started, so the player can be shown.
 */
const TheChaptersToHear = ({ book, tracks, saved, onListen }: TheChaptersToHearProps) => {
  const { state } = useTheBook({ followsPosition: true });
  const chapters = chaptersOf(tracks);
  const lasts = tracks.reduce((all, track) => all + track.durationSeconds, 0);
  const savedTrack =
    saved === null ? -1 : tracks.findIndex((track) => track.id === saved.chapterId);
  const savedPlace =
    saved === null || savedTrack === -1
      ? null
      : saved.isFinished
        ? lasts
        : tracks.slice(0, savedTrack).reduce((all, track) => all + track.durationSeconds, 0) +
          saved.positionSeconds;
  const place = state.book?.id === book.id ? state.bookPositionSeconds : savedPlace;
  const current =
    place === null || place >= lasts
      ? -1
      : Math.max(
          chapters.findLastIndex((chapter) => chapter.bookStartSeconds <= place),
          0,
        );

  return chapters.map((chapter, at) => (
    <AChapterLine
      key={`${at.toString()}:${chapter.title}`}
      number={at + 1}
      title={chapter.title}
      label={t("phone.aBook.aChapterToHear.listenFromTitle", { title: chapter.title })}
      lasts={chapter.bookEndSeconds - chapter.bookStartSeconds}
      heard={place === null ? 0 : place - chapter.bookStartSeconds}
      isCurrent={at === current}
      onChosen={() => {
        startAtChapter(thePhonesAudiobookPlayer(), book, tracks, at);
        onListen();
      }}
    />
  ));
};

TheChaptersToHear.displayName = "TheChaptersToHear";

export { TheChaptersToHear };
