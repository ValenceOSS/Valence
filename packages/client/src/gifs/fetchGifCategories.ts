import { readFromServer } from '@ValenceClient/query/readFromServer';
import { GifCategoriesSchema } from '@ValenceContracts/schemas/Gif';
import type { GifCategories } from '@ValenceContracts/schemas/Gif';

/**
 * Whether GIFs can be chosen as a picture on this server, and the categories to start browsing from.
 *
 * @returns Whether they are on, and the categories.
 */
const fetchGifCategories = (): Promise<GifCategories> =>
  readFromServer('/api/gifs/categories', GifCategoriesSchema);

export { fetchGifCategories };
