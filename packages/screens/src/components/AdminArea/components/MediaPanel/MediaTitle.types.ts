import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { TitleRow } from '@ValenceContracts/schemas/TitleList';
import type { UnreadableFile } from '@ValenceContracts/schemas/LibraryHealth';

type MediaTitle = {
  id: string;
  libraryId: string;
  kind: 'film' | 'version' | 'series' | 'season' | 'episode';
  name: string;
  order: string;
  year: number | null;
  lead: MediaSummary;
  episodes: MediaSummary[];
  parts: MediaTitle[];
  seasons: number;
  sizeBytes: number | null;
  addedAt: string;
  posterFrom: string | null;
  isMatched: boolean;
  row?: TitleRow;
  unreadable?: UnreadableFile;
};

export type { MediaTitle };
