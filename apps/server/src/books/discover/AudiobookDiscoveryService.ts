import type { AudiobookDiscovery } from '@ValenceContracts/schemas/AudiobookDiscovery';
import type {
  AudiobookFollow,
  AudiobookHidden,
  AudiobookPreferences,
} from '@ValenceContracts/schemas/AudiobookPreferences';
import type { Viewer } from '@ValenceServer/visibility/Viewer';

type AudiobookDiscoveryService = {
  discover: (viewer: Viewer, profileId: string) => Promise<AudiobookDiscovery>;
  requestKey: (title: string, author: string | null) => Promise<number | null>;
  preferences: (profileId: string) => Promise<AudiobookPreferences>;
  follow: (profileId: string, follow: AudiobookFollow) => Promise<void>;
  unfollow: (profileId: string, kind: AudiobookFollow['kind'], key: string) => Promise<void>;
  hide: (profileId: string, hidden: AudiobookHidden) => Promise<void>;
  unhide: (profileId: string, kind: AudiobookHidden['kind'], key: string) => Promise<void>;
};

export type { AudiobookDiscoveryService };
