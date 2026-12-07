import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';

type AudiobookFound = AudiobookMatch & {
  overview: string | null;
  genres: string[];
};

export type { AudiobookFound };
