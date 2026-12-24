import { z } from 'zod';
import type { GifCategory, GifPage } from '@ValenceContracts/schemas/Gif';

const BASE = 'https://api.klipy.com/api/v1';

const PER_PAGE = 24;

const FileSchema = z.object({ url: z.string().url() });

const SizeSchema = z.object({
  gif: FileSchema.extend({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  webp: FileSchema,
  jpg: FileSchema,
});

const ItemSchema = z.object({
  slug: z.string().min(1),
  title: z.string().catch(''),
  file: z.object({ sm: SizeSchema, md: SizeSchema }),
});

const PageSchema = z.object({
  data: z.object({
    data: z.array(z.object({}).passthrough()).catch([]),
    has_next: z.boolean().catch(false),
  }),
});

const CategoriesSchema = z.object({
  data: z.object({
    categories: z
      .array(
        z.object({
          category: z.string().min(1),
          query: z.string().min(1),
          preview_url: z.string().url(),
        }),
      )
      .catch([]),
  }),
});

type Fetch = (url: string) => Promise<Response>;

type Klipy = {
  search: (query: string, page: number) => Promise<GifPage | null>;
  categories: () => Promise<GifCategory[] | null>;
};

/**
 * Reads GIFs from KLIPY with the key an administrator gave, for whoever is choosing a moving
 * picture: a search when something was typed, what is trending when nothing was, and the
 * categories to start from. Anything KLIPY sends that is not a GIF, such as an advert, is left out.
 *
 * @param key - The KLIPY key.
 * @param customer - Who is asking, the same for the same profile, so KLIPY can keep their results.
 * @param fetchImpl - How to fetch.
 * @returns The reader, whose answers are null when KLIPY could not be reached or refused.
 */
const readKlipy = (key: string, customer: string, fetchImpl: Fetch = fetch): Klipy => {
  const read = async (path: string, query: Record<string, string>) => {
    const address = new URL(`${BASE}/${encodeURIComponent(key)}/gifs/${path}`);

    for (const [name, value] of Object.entries({ ...query, customer_id: customer })) {
      address.searchParams.set(name, value);
    }

    const response = await fetchImpl(address.toString()).catch(() => null);

    return response === null || !response.ok ? null : response.json().catch(() => null);
  };

  return {
    search: async (query, page) => {
      const answer = PageSchema.safeParse(
        await read(query === '' ? 'trending' : 'search', {
          ...(query === '' ? {} : { q: query }),
          page: String(page),
          per_page: String(PER_PAGE),
          content_filter: 'medium',
        }),
      );

      if (!answer.success) {
        return null;
      }

      const gifs = answer.data.data.data.flatMap((item) => {
        const gif = ItemSchema.safeParse(item);

        return gif.success
          ? [
              {
                id: gif.data.slug,
                title: gif.data.title,
                still: gif.data.file.sm.jpg.url,
                moving: gif.data.file.sm.webp.url,
                picture: gif.data.file.md.gif.url,
                width: gif.data.file.md.gif.width,
                height: gif.data.file.md.gif.height,
              },
            ]
          : [];
      });

      return { gifs, hasMore: answer.data.data.has_next };
    },
    categories: async () => {
      const answer = CategoriesSchema.safeParse(await read('categories', {}));

      return answer.success
        ? answer.data.data.categories.map((one) => ({
            name: one.category,
            query: one.query,
            preview: one.preview_url,
          }))
        : null;
    },
  };
};

export { readKlipy };
