import { z } from 'zod';
import { say } from '@ValenceI18n/say';

const ProfileControlsSchema = z.object({
  isKids: z.boolean(),
  mayRequest: z.boolean(),
  hidesExplicitMusic: z.boolean(),
  mayJoinParties: z.boolean(),
  mayChangeSettings: z.boolean(),
});

const ProfileControlsChangeSchema = ProfileControlsSchema.partial().refine(
  (change) => Object.values(change).some((value) => value !== undefined),
  { message: say('contracts.schemas.profileControls.changeAtLeastOneControl') },
);

type ProfileControls = z.infer<typeof ProfileControlsSchema>;

type ProfileControlsChange = z.infer<typeof ProfileControlsChangeSchema>;

export type { ProfileControls, ProfileControlsChange };

export { ProfileControlsChangeSchema, ProfileControlsSchema };
