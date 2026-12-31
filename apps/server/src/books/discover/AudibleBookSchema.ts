import { z } from "zod";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";

const AudibleBookSchema = z.object({
  asin: z.string(),
  title: z.string(),
  authors: z.array(z.string()),
  narrators: z.array(z.string()),
  series: z
    .object({ asin: z.string(), name: z.string(), position: z.string().nullable() })
    .nullable(),
  releaseDate: z.string().nullable(),
  runtimeMinutes: z.number().nullable(),
  coverUrl: z.string().nullable(),
  genres: z.array(z.string()),
}) satisfies z.ZodType<AudibleBook>;

export { AudibleBookSchema };
