import type { RadioIconScope, RadioStation } from '@ValenceContracts/schemas/RadioStation';

type RadioIcon = {
  scope: RadioIconScope;
  url: string | null;
  pictureName: string | null;
};

type RadioStore = {
  list: (profileId: string) => Promise<RadioStation[]>;
  keep: (
    profileId: string,
    station: RadioStation,
    change: { isFavourite?: boolean; isPlayed?: boolean; isOwn?: boolean },
  ) => Promise<void>;
  forget: (profileId: string, key: string) => Promise<void>;
  iconsFor: (profileId: string, keys: readonly string[]) => Promise<Map<string, RadioIcon>>;
  setIcon: (
    ownerId: string | null,
    key: string,
    icon: { url: string } | { pictureName: string },
  ) => Promise<string | null>;
  dropIcon: (ownerId: string | null, key: string) => Promise<string | null>;
};

export type { RadioIcon, RadioStore };
