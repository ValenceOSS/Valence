import type { MediaSummary } from '@ValenceContracts/schemas/Library';

type ACardProps = {
  media: MediaSummary;
  asProgramme: boolean;
  watched?: number;
  isCarryingOn?: boolean;
  count?: number;
  wide?: number;
  isStill?: boolean;
  look?: 'poster' | 'art';
  flag?: string | null;
  onLookAt: (mediaId: string) => void;
  onLookAtShow: (libraryId: string, showId: string) => void;
  onHold?: (media: MediaSummary) => void;
};

export type { ACardProps };
