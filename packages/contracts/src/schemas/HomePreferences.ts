import { z } from 'zod';

const HomePreferencesSchema = z.object({
  leftOutLibraryIds: z.array(z.string().uuid()).default([]),
  leftOutGenres: z.array(z.string()).default([]),
});

const HomePreferencesChangeSchema = z.object({
  leftOutLibraryIds: z.array(z.string().uuid()).max(200).optional(),
  leftOutGenres: z.array(z.string().trim().min(1).max(128)).max(200).optional(),
});

type HomePreferences = z.infer<typeof HomePreferencesSchema>;

type HomePreferencesChange = z.infer<typeof HomePreferencesChangeSchema>;

export type { HomePreferences, HomePreferencesChange };

export { HomePreferencesChangeSchema, HomePreferencesSchema };
