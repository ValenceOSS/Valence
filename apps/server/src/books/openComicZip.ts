import { extname } from "node:path";
import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import { imageTypeFor } from "@ValenceServer/books/imageTypeFor";
import { COMIC_INFO, readComicInfo } from "@ValenceServer/books/readComicInfo";
import { inPageOrder } from "@ValenceServer/books/inPageOrder";
import { readZipDirectory } from "@ValenceCore/zip/readZipDirectory";
import { MOST_XML_BYTES } from "@ValenceServer/books/MOST_XML_BYTES";
import { readZipEntry } from "@ValenceServer/books/readZipEntry";
import type { ZipEntry } from "@ValenceCore/zip/readZipDirectory";
import type { FixedBook } from "@ValenceServer/books/BookFile";

/**
 * Opens a comic archive, which is a zip of pictures and not much else.
 *
 * Only the archive's own listing is read, never its contents: a volume of manga is half a gigabyte
 * of pictures, and knowing how many pages it holds should not cost the price of decompressing them.
 * A page is inflated when somebody turns to it, and one at a time.
 *
 * Anything in the archive that is not a picture is left out — a listing of contents, a note from
 * whoever made it — because it is not a page and nobody turning pages wants to land on it.
 *
 * @param path - The archive.
 * @param onProblem - Told why, where the file is not a comic it can read.
 * @returns The pages and how to read one, or nothing where this is not a comic archive.
 */
const openComicZip = async (
  path: string,
  onProblem?: (reason: Message) => void,
): Promise<FixedBook | null> => {
  const entries = await readZipDirectory(path);

  if (entries === null) {
    onProblem?.(
      toMessage("server.books.unreadable.notAnArchive", {
        archive: "ZIP",
        extension: extname(path).slice(1).toLowerCase(),
      }),
    );

    return null;
  }

  const pages = new Map<string, ZipEntry>();

  let described: ZipEntry | null = null;

  for (const entry of entries) {
    if (imageTypeFor(entry.name) !== null) {
      pages.set(entry.name, entry);
    }

    if (entry.name.toLowerCase().endsWith(COMIC_INFO)) {
      described = entry;
    }
  }

  const ordered = inPageOrder([...pages.keys()]);

  if (ordered.length === 0) {
    onProblem?.(toMessage("server.books.unreadable.comicHasNoPictures"));

    return null;
  }

  const describedBytes =
    described === null ? null : await readZipEntry(path, described, MOST_XML_BYTES);
  const about =
    describedBytes === null ? null : readComicInfo(new TextDecoder().decode(describedBytes));

  return {
    layout: "fixed",
    pageCount: ordered.length,
    ...(about === null ? {} : { about }),
    readPage: async (at) => {
      const name = ordered[at];
      const entry = name === undefined ? undefined : pages.get(name);
      const contentType = name === undefined ? null : imageTypeFor(name);

      if (entry === undefined || contentType === null) {
        return null;
      }

      const bytes = await readZipEntry(path, entry);

      return bytes === null ? null : { bytes, contentType };
    },
  };
};

export { openComicZip };
