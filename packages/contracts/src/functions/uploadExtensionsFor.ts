import { isAudiobookFormat } from '@ValenceContracts/schemas/Book';
import { AUDIO_FILE_EXTENSIONS } from '@ValenceContracts/constants/AUDIO_FILE_EXTENSIONS';
import { BOOK_FILE_FORMATS } from '@ValenceContracts/constants/BOOK_FILE_FORMATS';
import { TEXT_SUBTITLE_EXTENSIONS } from '@ValenceContracts/constants/TEXT_SUBTITLE_EXTENSIONS';
import { VIDEO_FILE_EXTENSIONS } from '@ValenceContracts/constants/VIDEO_FILE_EXTENSIONS';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';

/**
 * The extensions of the files a library of a given kind reads: video and the subtitles that go with
 * it for films, programmes and anime, tracks for music, the formats a book comes in for books, and only those listened to for
 * audiobooks.
 *
 * @param kind - The kind of library.
 * @returns The extensions, lower case and without their dot, in alphabetical order.
 */
const uploadExtensionsFor = (kind: LibraryKind): readonly string[] => {
  switch (kind) {
    case 'movies':
    case 'shows':
    case 'anime':
      return [...VIDEO_FILE_EXTENSIONS, ...TEXT_SUBTITLE_EXTENSIONS].sort();
    case 'music':
      return [...AUDIO_FILE_EXTENSIONS].sort();
    case 'books':
      return [...BOOK_FILE_FORMATS.keys()].sort();
    case 'audiobooks':
      return [...BOOK_FILE_FORMATS.entries()]
        .filter(([, format]) => isAudiobookFormat(format))
        .map(([extension]) => extension)
        .sort();
  }
};

export { uploadExtensionsFor };
