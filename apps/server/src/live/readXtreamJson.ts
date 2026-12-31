import { readRemoteText } from "@ValenceServer/live/readRemoteText";
import type { z } from "zod";

/**
 * Reads one of an Xtream provider's JSON answers: fetched no larger than it may be, then checked
 * against the shape it must have, since the provider's word is untrusted.
 *
 * @param address - The answer's address.
 * @param mostBytes - The most it may be.
 * @param schema - The shape it must have.
 * @param fetcher - How a request is sent.
 * @returns The answer, or nothing where it could not be fetched or is not that shape.
 */
const readXtreamJson = async <Shape extends z.ZodType>(
  address: string,
  mostBytes: number,
  schema: Shape,
  fetcher: typeof fetch,
): Promise<z.infer<Shape> | null> => {
  const text = await readRemoteText(address, mostBytes, fetcher);

  if (text === null) {
    return null;
  }

  try {
    const parsed = schema.safeParse(JSON.parse(text));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

export { readXtreamJson };
