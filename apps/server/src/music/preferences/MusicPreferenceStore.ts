import type {
  MusicPreferences,
  MusicPreferencesChange,
} from '@ValenceContracts/schemas/MusicPreferences';

type MusicPreferenceStore = {
  read: (profileId: string) => Promise<MusicPreferences>;
  change: (profileId: string, change: MusicPreferencesChange) => Promise<MusicPreferences>;
};

export type { MusicPreferenceStore };
