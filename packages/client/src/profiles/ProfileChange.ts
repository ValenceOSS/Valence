import type { z } from 'zod';
import type { ViewerProfileRequestSchema } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileRequest = z.infer<typeof ViewerProfileRequestSchema>;

type ProfileChange = { [Key in keyof ProfileRequest]?: Exclude<ProfileRequest[Key], undefined> };

export type { ProfileChange };
