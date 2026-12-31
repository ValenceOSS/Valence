import { z } from "zod";
import { ReleaseTypeSchema } from "@ValenceContracts/schemas/MediaRequest";

const DiscographyReleaseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  type: ReleaseTypeSchema.nullable(),
  year: z.number().int().nullable(),
  coverUrl: z.string().nullable(),
  albumId: z.string().nullable(),
});

const ArtistDiscographySchema = z.object({
  musicBrainzId: z.string().uuid(),
  releases: z.array(DiscographyReleaseSchema),
});

type DiscographyRelease = z.infer<typeof DiscographyReleaseSchema>;
type ArtistDiscography = z.infer<typeof ArtistDiscographySchema>;

export type { ArtistDiscography, DiscographyRelease };

export { ArtistDiscographySchema, DiscographyReleaseSchema };
