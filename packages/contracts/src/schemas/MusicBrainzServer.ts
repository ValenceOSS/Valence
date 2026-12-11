import { z } from 'zod';

const MusicBrainzServerSchema = z.object({
  address: z.string().default(''),
  fallsBack: z.boolean().default(true),
});

const MUSICBRAINZ_SERVER_DEFAULTS = MusicBrainzServerSchema.parse({});

const MusicBrainzServerChangeSchema = z.object({
  address: z
    .string()
    .trim()
    .max(500)
    .refine((given) => given === '' || /^https?:\/\/[^\s/]+/u.test(given)),
  fallsBack: z.boolean(),
});

type MusicBrainzServer = z.infer<typeof MusicBrainzServerSchema>;
type MusicBrainzServerChange = z.infer<typeof MusicBrainzServerChangeSchema>;

export type { MusicBrainzServer, MusicBrainzServerChange };

export { MUSICBRAINZ_SERVER_DEFAULTS, MusicBrainzServerChangeSchema, MusicBrainzServerSchema };
