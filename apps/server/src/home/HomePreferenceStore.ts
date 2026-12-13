import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';

type HomePreferenceStore = {
  read: (profileId: string) => Promise<HomePreferences>;
  change: (profileId: string, change: HomePreferencesChange) => Promise<HomePreferences>;
};

export type { HomePreferenceStore };
