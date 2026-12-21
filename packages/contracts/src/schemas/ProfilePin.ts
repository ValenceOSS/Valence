import { z } from 'zod';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import { PROFILE_CHOICE_NEEDS } from '@ValenceContracts/constants/PROFILE_CHOICE_NEEDS';
import { PIN_DIGITS } from '@ValenceContracts/constants/PIN_DIGITS';

const PinSchema = z.string().regex(new RegExp(`^\\d{${PIN_DIGITS.toString()}}$`, 'u'));

const ChooseProfileSchema = z.object({
  pin: z.string().max(64).optional(),
  newPin: PinSchema.optional(),
  understands: z.array(z.string().max(40)).max(20).optional(),
  isOnlyChecking: z.boolean().optional(),
});

const ProfilePinChangeSchema = z.object({ pin: PinSchema.nullable() });

const ProfileChoiceRefusalSchema = RefusalSchema.extend({
  needs: z.enum(PROFILE_CHOICE_NEEDS).optional(),
});

type ChooseProfile = z.infer<typeof ChooseProfileSchema>;
type ProfileChoiceRefusal = z.infer<typeof ProfileChoiceRefusalSchema>;

export type { ChooseProfile, ProfileChoiceRefusal };

export { ChooseProfileSchema, PinSchema, ProfileChoiceRefusalSchema, ProfilePinChangeSchema };
