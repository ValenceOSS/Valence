import { z } from 'zod';
import { AUDIOBOOK_FOLLOW_KINDS } from '@ValenceContracts/constants/AUDIOBOOK_FOLLOW_KINDS';
import { AUDIOBOOK_HIDDEN_KINDS } from '@ValenceContracts/constants/AUDIOBOOK_HIDDEN_KINDS';

const AudiobookFollowSchema = z.object({
  kind: z.enum(AUDIOBOOK_FOLLOW_KINDS),
  key: z.string().trim().min(1).max(255),
  name: z.string().trim().min(1).max(300),
});

const AudiobookHiddenSchema = z.object({
  kind: z.enum(AUDIOBOOK_HIDDEN_KINDS),
  key: z.string().trim().min(1).max(255),
  name: z.string().trim().min(1).max(300),
});

const AudiobookPreferencesSchema = z.object({
  follows: z.array(AudiobookFollowSchema),
  hidden: z.array(AudiobookHiddenSchema),
});

type AudiobookFollow = z.infer<typeof AudiobookFollowSchema>;

type AudiobookHidden = z.infer<typeof AudiobookHiddenSchema>;

type AudiobookPreferences = z.infer<typeof AudiobookPreferencesSchema>;

export type { AudiobookFollow, AudiobookHidden, AudiobookPreferences };

export { AudiobookFollowSchema, AudiobookHiddenSchema, AudiobookPreferencesSchema };
