import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';

type RecordingListProps = {
  matches: readonly AudiobookMatch[];
  filesSeconds: number | null;
  files?: readonly string[];
  onChoose: (match: AudiobookMatch) => void;
  saysFilesLength?: boolean;
  isInWell?: boolean;
};

export type { RecordingListProps };
