import { readFromServer } from '@ValenceClient/query/readFromServer';
import { GifPageSchema } from '@ValenceContracts/schemas/Gif';
import type { GifPage } from '@ValenceContracts/schemas/Gif';

/**
 * One page of GIFs to choose a picture from: those matching what was typed, or what is trending
 * when nothing was.
 *
 * @param query - What was typed.
 * @param page - Which page, from one.
 * @returns The page.
 */
const searchGifs = (query: string, page = 1): Promise<GifPage> => {
  const asked = new URLSearchParams({ page: String(page) });

  if (query.trim() !== '') {
    asked.set('q', query.trim());
  }

  return readFromServer(`/api/gifs?${asked.toString()}`, GifPageSchema);
};

export { searchGifs };
