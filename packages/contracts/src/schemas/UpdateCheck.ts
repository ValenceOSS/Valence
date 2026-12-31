import { z } from "zod";
import { MessageSchema } from "@ValenceI18n/MessageSchema";
import { PublishedReleaseSchema } from "@ValenceContracts/schemas/PublishedRelease";
import { DevBuildCheckSchema } from "@ValenceContracts/schemas/DevBuildCheck";

const UpdateCheckSchema = z.object({
  current: z.string(),
  latest: z.string().nullable(),
  isNewer: z.boolean(),
  publishedAt: z.string().datetime().nullable(),
  notes: z.string().nullable(),
  url: z.string().url().nullable(),
  history: z.array(PublishedReleaseSchema).default([]),
  checkedAt: z.string().datetime().nullable(),
  isEnabled: z.boolean(),
  problem: MessageSchema.nullable(),
  dev: DevBuildCheckSchema.nullable().default(null),
});

type UpdateCheck = z.infer<typeof UpdateCheckSchema>;

export type { UpdateCheck };

export { UpdateCheckSchema };
