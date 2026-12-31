import { toMessage } from "@ValenceI18n/toMessage";
import { soundOf } from "@ValenceServer/library/unreadable/soundOf";
import { SoundlessFileError } from "@ValenceServer/library/unreadable/SoundlessFileError";
import { parseAudioFile } from "@ValenceServer/music/parseAudioFile";
import { audiobookFromMetadata } from "@ValenceServer/books/audiobookFromMetadata";
import type { ListenBook } from "@ValenceServer/books/BookFile";

/**
 * Opens an audiobook's file — an m4b holding a whole book, or one track of many — for its length,
 * its chapter marks and its tags.
 *
 * @param path - Where the file is.
 * @returns The book. Where the file cannot be read as sound, what reading it threw is thrown, so a
 *   scan can say why.
 */
const openAudiobook = async (path: string): Promise<ListenBook> => {
  const meta = await parseAudioFile(path, { duration: true, includeChapters: true });

  soundOf(meta);

  const book = audiobookFromMetadata(meta);

  if (book === null) {
    throw new SoundlessFileError(toMessage("server.library.unreadable.noSound"));
  }

  return book;
};

export { openAudiobook };
