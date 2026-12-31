import { z } from "zod";
import { LibraryKindSchema } from "@ValenceContracts/schemas/Library";

const ProfileLibrarySchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: LibraryKindSchema.optional(),
  flavour: z.string().nullable().optional(),
  from: z.string().nullable().optional(),
  linkedServerId: z.string().nullable().optional(),
  mayView: z.boolean(),
  maximumAge: z.number().int().min(0).max(21).nullable(),
  allowsUnrated: z.boolean(),
  accountMaximumAge: z.number().int().min(0).max(21).nullable(),
  itemCount: z.number().int().nonnegative().optional(),
});

const ProfileLibrariesSchema = z.object({ libraries: z.array(ProfileLibrarySchema) });

const ProfileCeilingRequestSchema = z.object({
  maximumAge: z.number().int().min(0).max(21),
  allowsUnrated: z.boolean().default(false),
});

const MayRequestSchema = z.object({ mayRequest: z.boolean() });

type ProfileLibrary = z.infer<typeof ProfileLibrarySchema>;

export type { ProfileLibrary };

export {
  MayRequestSchema,
  ProfileCeilingRequestSchema,
  ProfileLibrariesSchema,
  ProfileLibrarySchema,
};
