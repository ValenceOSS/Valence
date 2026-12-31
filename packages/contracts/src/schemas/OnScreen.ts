import { z } from "zod";
import { CastMemberSchema } from "@ValenceContracts/schemas/Library";
import { MusicTrackSchema } from "@ValenceContracts/schemas/Music";

const StretchSchema = z.object({
  startSeconds: z.number().nonnegative(),
  endSeconds: z.number().nonnegative(),
});

const PersonOnScreenSchema = CastMemberSchema.extend({
  personId: z.number().int().positive(),
  appearances: z.array(StretchSchema),
});

const SongOnScreenSchema = StretchSchema.extend({
  title: z.string(),
  artist: z.string(),
  coverUrl: z.string().nullable(),
  track: MusicTrackSchema.nullable(),
});

const OnScreenSchema = z.object({
  people: z.array(PersonOnScreenSchema),
  songs: z.array(SongOnScreenSchema),
});

const NOBODY_ON_SCREEN: OnScreen = { people: [], songs: [] };

type Stretch = z.infer<typeof StretchSchema>;
type PersonOnScreen = z.infer<typeof PersonOnScreenSchema>;
type SongOnScreen = z.infer<typeof SongOnScreenSchema>;
type OnScreen = z.infer<typeof OnScreenSchema>;

export type { OnScreen, PersonOnScreen, SongOnScreen, Stretch };

export { NOBODY_ON_SCREEN, OnScreenSchema, StretchSchema };
