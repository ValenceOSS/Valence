import type {
  AudiobookFollow,
  AudiobookHidden,
  AudiobookPreferences,
} from '@ValenceContracts/schemas/AudiobookPreferences';

type FollowedSeries = { seriesAsin: string; name: string };

type AudiobookPreferenceStore = {
  read: (profileId: string) => Promise<AudiobookPreferences>;
  follow: (profileId: string, follow: AudiobookFollow) => Promise<void>;
  unfollow: (profileId: string, kind: AudiobookFollow['kind'], key: string) => Promise<void>;
  hide: (profileId: string, hidden: AudiobookHidden) => Promise<void>;
  unhide: (profileId: string, kind: AudiobookHidden['kind'], key: string) => Promise<void>;
  followedSeries: () => Promise<FollowedSeries[]>;
  seen: (seriesAsin: string) => Promise<ReadonlyMap<string, string | null>>;
  see: (
    seriesAsin: string,
    books: readonly { asin: string; releaseDate: string | null }[],
  ) => Promise<void>;
};

export type { AudiobookPreferenceStore, FollowedSeries };
