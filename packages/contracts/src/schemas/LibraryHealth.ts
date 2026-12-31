import { z } from "zod";
import { MessageSchema } from "@ValenceI18n/MessageSchema";

const HEALTH_PROBLEMS = ["unmatched", "noArtwork", "duplicate", "unreadable"] as const;

const HealthProblemSchema = z.enum(HEALTH_PROBLEMS);

const HealthItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  year: z.number().int().nullable(),
  libraryId: z.string(),
  libraryName: z.string(),
  path: z.string(),
  group: z.string().nullable(),
});

const HealthListSchema = z.object({
  total: z.number().int().nonnegative(),
  items: z.array(HealthItemSchema),
});

const UnreadableFileSchema = z.object({
  path: z.string(),
  libraryId: z.string(),
  libraryName: z.string(),
  reason: MessageSchema,
  atMs: z.number().int().nonnegative(),
  isFolder: z.boolean().default(false),
  sizeBytes: z.number().int().nonnegative().nullable().default(null),
});

const UnreadableFilesSchema = z.object({
  total: z.number().int().nonnegative(),
  items: z.array(UnreadableFileSchema),
});

const LibraryHealthSchema = z.object({
  checkedAt: z.string().datetime(),
  titles: z.number().int().nonnegative().optional(),
  unmatched: HealthListSchema,
  noArtwork: HealthListSchema,
  duplicate: HealthListSchema,
  unreadable: HealthListSchema,
  unreadableFiles: UnreadableFilesSchema.optional(),
});

type HealthProblem = z.infer<typeof HealthProblemSchema>;
type HealthItem = z.infer<typeof HealthItemSchema>;
type HealthList = z.infer<typeof HealthListSchema>;
type LibraryHealth = z.infer<typeof LibraryHealthSchema>;
type UnreadableFile = z.infer<typeof UnreadableFileSchema>;

export type { HealthItem, HealthList, HealthProblem, LibraryHealth, UnreadableFile };

export {
  HEALTH_PROBLEMS,
  HealthItemSchema,
  HealthListSchema,
  HealthProblemSchema,
  LibraryHealthSchema,
  UnreadableFileSchema,
};
