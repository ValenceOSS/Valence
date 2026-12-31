/* oxlint-disable valence/no-hard-coded-strings -- Hardcover's own query language, read by Hardcover rather than by people */
import { z } from "zod";
import { askHardcover } from "@ValenceServer/books/discover/askHardcover";
import type { NamedBook } from "@ValenceServer/books/about/createBookIdResolver";

const NameSchema = z.object({
  data: z.object({
    books: z
      .array(
        z.object({
          title: z.string(),
          contributions: z
            .array(
              z.object({
                contribution: z.string().nullish(),
                author: z.object({ name: z.string() }).nullable().catch(null),
              }),
            )
            .catch([]),
        }),
      )
      .catch([]),
  }),
});

/**
 * A book's title and who wrote it, as Hardcover names the book with the id given.
 *
 * @param fetcher - How to reach Hardcover.
 * @param key - The household's Hardcover key.
 * @param id - The book's Hardcover id.
 * @returns Its title and author, or nothing where Hardcover has no such book.
 */
const readHardcoverName = async (
  fetcher: typeof fetch,
  key: string,
  id: number,
): Promise<NamedBook | null> => {
  const book =
    NameSchema.safeParse(
      await askHardcover(
        fetcher,
        key,
        `query Name($id: Int!) { books(where: {id: {_eq: $id}}) { title contributions { contribution author { name } } } }`,
        { id },
      ),
    ).data?.data.books[0] ?? null;

  return book === null
    ? null
    : {
        title: book.title,
        author:
          book.contributions.find(
            (one) =>
              (one.contribution ?? null) === null || one.contribution?.toLowerCase() === "author",
          )?.author?.name ?? null,
      };
};

export { readHardcoverName };
