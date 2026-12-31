import { openComicRar } from "@ValenceServer/books/openComicRar";
import { openEpub } from "@ValenceServer/books/openEpub";
import { openComicZip } from "@ValenceServer/books/openComicZip";
import { openPortableDocument } from "@ValenceServer/books/openPortableDocument";
import { openAudiobook } from "@ValenceServer/books/openAudiobook";
import { isAudiobookFormat } from "@ValenceContracts/schemas/Book";
import { BOOK_FILE_FORMATS } from "@ValenceContracts/constants/BOOK_FILE_FORMATS";
import type { BookFormat } from "@ValenceContracts/schemas/Book";
import type { Message } from "@ValenceI18n/MessageSchema";
import type { OpenedBook } from "@ValenceServer/books/BookFile";

/**
 * What kind of book a file is, judged by its name.
 *
 * By name rather than by content, because this is asked of every file in a library during a scan and
 * opening each one to find out would make a scan cost the library rather than the difference. A file
 * that lies about itself fails when somebody opens it, which is the right place for it to fail.
 *
 * @param path - The file.
 * @returns What it claims to be, or nothing where it claims to be nothing Valence reads.
 */
const bookFormatOf = (path: string): BookFormat | null => {
  const at = path.lastIndexOf(".");

  return at === -1 ? null : (BOOK_FILE_FORMATS.get(path.slice(at + 1).toLowerCase()) ?? null);
};

/**
 * Opens a book, whatever it happens to be stored as.
 *
 * One door onto four formats, so that nothing above this has to know which it is holding. What comes
 * back says how it wants to be read: a fixed book hands over pages as pictures, and a reflowing one
 * hands over documents that lay themselves out against whatever screen they reach.
 *
 * @param path - The file.
 * @param addressFor - Turns a path inside a book into one this server serves, which only a book that
 *   reflows has any use for: its pictures live inside it, where no browser can reach them.
 * @param onProblem - Told why a file was refused where it could be opened but is not allowed to be.
 * @returns The book, or nothing where it cannot be opened as one.
 */
const openBookFile = async (
  path: string,
  addressFor: (href: string) => string | null = () => null,
  onProblem?: (reason: Message) => void,
): Promise<OpenedBook | null> => {
  const format = bookFormatOf(path);

  if (format === "cbz") {
    return openComicZip(path, onProblem);
  }

  if (format === "cbr") {
    return openComicRar(path, onProblem);
  }

  if (format === "pdf") {
    return openPortableDocument(path, onProblem);
  }

  if (format === "epub") {
    return openEpub(path, addressFor, onProblem);
  }

  if (format !== null && isAudiobookFormat(format)) {
    return openAudiobook(path);
  }

  return null;
};

export { bookFormatOf, openBookFile };
