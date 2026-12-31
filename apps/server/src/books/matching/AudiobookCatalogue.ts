import type { AudiobookSource } from "@ValenceContracts/schemas/AudiobookMatch";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { RecordingChapters } from "@ValenceServer/books/matching/RecordingChapters";

type AudiobookAsk = {
  title?: string;
  author?: string;
  narrator?: string;
  keywords?: string;
  asin?: string;
};

type AudiobookCatalogue = {
  sources: () => Promise<AudiobookSource[]>;
  search: (source: AudiobookSource, ask: AudiobookAsk) => Promise<AudiobookFound[]>;
  find: (source: AudiobookSource, id: string) => Promise<AudiobookFound | null>;
  chapters: (asin: string) => Promise<RecordingChapters | null>;
  picture: (url: string) => Promise<Uint8Array | null>;
};

export type { AudiobookAsk, AudiobookCatalogue };
