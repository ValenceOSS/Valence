import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import type { Book } from '@ValenceContracts/schemas/Book';

/**
 * A book for a test about series, in one where it says so.
 *
 * @param title - What it is called, which is also its id.
 * @param series - The series it is in, and its place.
 * @param year - When it came out.
 * @param authors - Who wrote it.
 * @returns The book.
 */
const aBookInSeries = (
  title: string,
  series: { name: string; position: number | null } | null = null,
  year: number | null = null,
  authors: string[] | null = null,
): Book => ({ ...anAudiobook().book, id: title, title, series, year, authors });

export { aBookInSeries };
