import { z } from "zod";
import { RecentSearchSchema } from "@ValenceContracts/schemas/RecentSearch";

const RecentSearchChangeSchema = z.discriminatedUnion("kind", [
  RecentSearchSchema.extend({ kind: z.literal("remember") }),
  z.object({ kind: z.literal("forget"), words: z.string() }),
  z.object({ kind: z.literal("clear") }),
]);

type RecentSearchChange = z.infer<typeof RecentSearchChangeSchema>;

export type { RecentSearchChange };

export { RecentSearchChangeSchema };
