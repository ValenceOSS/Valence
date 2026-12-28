import { chaptersForRecording } from '@ValenceServer/books/matching/chaptersForRecording';
import { pickConfidentMatch } from '@ValenceServer/books/matching/pickConfidentMatch';
import { scoredSubjectOf } from '@ValenceServer/books/matching/scoredSubjectOf';
import { findSayingWhy } from '@ValenceServer/sources/findSayingWhy';
import type { AudiobookCatalogue } from '@ValenceServer/books/matching/AudiobookCatalogue';
import type { BookMatchSubject } from '@ValenceServer/books/matching/BookMatchSubject';
import type { MatchedChapter } from '@ValenceServer/books/matching/MatchedChapter';

/**
 * Looks an audiobook up on Audible for its chapter list: by the Audible id its files name, or by its
 * title and author where one recording is surely the same. A recording that lasts longer or shorter
 * than the files is no use, since its times would not line up.
 *
 * @param catalogue - The catalogues.
 * @param subject - The audiobook.
 * @returns The chapters, or nothing where there are none to take.
 * @throws Where Audible could not be asked, so that it is asked again another day.
 */
const findOnlineChapters = async (
  catalogue: AudiobookCatalogue,
  subject: BookMatchSubject,
): Promise<MatchedChapter[] | null> => {
  const { asin } = subject;
  const author = subject.book.authors?.[0];
  const { found, refusal } = await findSayingWhy(async () => {
    const named = asin === null ? null : await catalogue.find('audible', asin);
    const recordings =
      named === null
        ? await catalogue.search('audible', {
            title: subject.book.title,
            ...(author === undefined ? {} : { author }),
          })
        : [named];
    const picked = pickConfidentMatch(scoredSubjectOf(subject), recordings);

    return picked?.isSure === true
      ? ((await chaptersForRecording(catalogue, subject, picked.match)) ?? [])
      : [];
  });

  if (refusal !== null) {
    throw new Error(refusal.error);
  }

  return found.length === 0 ? null : found;
};

export { findOnlineChapters };
