import type { RadioBrowse, RadioStation } from '@ValenceContracts/schemas/RadioStation';
import type { RadioRelay } from '@ValenceServer/radio/createRadioRelay';
import type { RadioSearch } from '@ValenceServer/radio/readRadioBrowser';
import type { RadioStore } from '@ValenceServer/radio/RadioStore';

type RadioOptions = {
  store: RadioStore;
  relay: RadioRelay;
  search: (search: RadioSearch) => Promise<RadioStation[]>;
  browse: () => Promise<RadioBrowse>;
  iconDirectory: string;
};

export type { RadioOptions };
