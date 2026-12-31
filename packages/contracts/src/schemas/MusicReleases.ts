import { z } from "zod";
import { CatalogueTitleSchema } from "@ValenceContracts/schemas/CatalogueTitle";

const MusicReleasesSchema = z.object({
  releases: z.array(
    z.object({
      title: CatalogueTitleSchema,
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      isOut: z.boolean(),
    }),
  ),
});

type MusicReleases = z.infer<typeof MusicReleasesSchema>;

export type { MusicReleases };

export { MusicReleasesSchema };
