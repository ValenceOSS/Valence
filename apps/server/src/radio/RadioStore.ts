import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

type RadioStore = {
  list: (profileId: string) => Promise<RadioStation[]>;
  keep: (
    profileId: string,
    station: RadioStation,
    change: { isFavourite?: boolean; isPlayed?: boolean; isOwn?: boolean },
  ) => Promise<void>;
  forget: (profileId: string, key: string) => Promise<void>;
};

export type { RadioStore };
