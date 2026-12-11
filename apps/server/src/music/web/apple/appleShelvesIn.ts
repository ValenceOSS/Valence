import { z } from 'zod';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';

const SERVER_DATA =
  /<script type="application\/json" id="serialized-server-data">([\s\S]*?)<\/script>/;

const ShelfSchema = z.object({
  id: z.string().catch(''),
  itemKind: z.string().catch(''),
  header: z
    .object({
      item: z.object({ titleLink: z.object({ title: z.string() }).optional() }).optional(),
    })
    .optional()
    .catch(undefined),
  items: z.array(JsonValueSchema).catch([]),
});

const PageSchema = z.object({
  data: z.array(z.object({ data: z.object({ sections: z.array(ShelfSchema).catch([]) }) })).min(1),
});

type AppleShelf = {
  id: string;
  kind: string;
  title: string | null;
  items: JsonValue[];
};

/**
 * Reads the shelves an Apple Music web page is built from, out of the data the page carries for
 * itself, each with its kind, its heading where it has one, and its items as they are.
 *
 * @param html - The page.
 * @returns Its shelves, or none where the page carries no such data.
 */
const appleShelvesIn = (html: string): AppleShelf[] => {
  const carried = SERVER_DATA.exec(html)?.[1];

  if (carried === undefined) {
    return [];
  }

  let parsed: JsonValue;

  try {
    parsed = JsonValueSchema.parse(JSON.parse(carried));
  } catch {
    return [];
  }

  const page = PageSchema.safeParse(parsed);

  return page.success
    ? (page.data.data[0]?.data.sections ?? []).map((shelf) => ({
        id: shelf.id,
        kind: shelf.itemKind,
        title: shelf.header?.item?.titleLink?.title ?? null,
        items: shelf.items,
      }))
    : [];
};

export type { AppleShelf };

export { appleShelvesIn };
