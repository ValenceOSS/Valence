import { z } from 'zod';
import { HOME_SECTIONS } from '@ValenceContracts/constants/HOME_SECTIONS';

const HomePreferencesSchema = z.object({
  leftOutLibraryIds: z.array(z.string().uuid()).default([]),
  leftOutGenres: z.array(z.string()).default([]),
  leftOutSections: z.array(z.string()).default([]),
});

const HomePreferencesChangeSchema = z.object({
  leftOutLibraryIds: z.array(z.string().uuid()).max(200).optional(),
  leftOutGenres: z.array(z.string().trim().min(1).max(128)).max(200).optional(),
  leftOutSections: z.array(z.enum(HOME_SECTIONS)).max(HOME_SECTIONS.length).optional(),
});

type HomePreferences = z.infer<typeof HomePreferencesSchema>;

type HomePreferencesChange = z.infer<typeof HomePreferencesChangeSchema>;

export type { HomePreferences, HomePreferencesChange };

export { HomePreferencesChangeSchema, HomePreferencesSchema };
