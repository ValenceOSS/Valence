import type {
  AudiobookField,
  AudiobookMatchPreview,
  AudiobookSource,
} from '@ValenceContracts/schemas/AudiobookMatch';

type CoverChoice = {
  source: AudiobookSource;
  id: string;
  title: string;
  narrators: readonly string[];
  coverUrl: string;
};

type RecordingCompareProps = {
  bookId: string;
  preview: AudiobookMatchPreview;
  covers: readonly CoverChoice[];
  taken: ReadonlySet<AudiobookField>;
  onTake: (field: AudiobookField, isTaken: boolean) => void;
  coverFrom: { source: AudiobookSource; id: string } | null;
  onCover: (choice: { source: AudiobookSource; id: string } | null) => void;
};

export type { CoverChoice, RecordingCompareProps };
