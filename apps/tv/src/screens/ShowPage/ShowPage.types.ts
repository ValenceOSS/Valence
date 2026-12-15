import type { MediaSummary } from '@ValenceContracts/schemas/Library';

type ShowPageProps = {
  libraryId: string;
  showId: string;
  viewerId: string | null;
  onOpenPerson: (personId: number) => void;
  onOpen: (media: MediaSummary) => void;
  onPlay: (episode: MediaSummary, startSeconds: number) => void;
  onShuffle?: (episode: MediaSummary) => void;
  onRequestMore?: (tmdbId: number) => void;
};

export type { ShowPageProps };
