import type { ListenedView } from '@ValenceTv/music/ListenedView';
import type { LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type Place =
  | { kind: 'film'; mediaId: string; mood: string | null }
  | { kind: 'show'; libraryId: string; showId: string; mood: string | null }
  | { kind: 'person'; personId: number; mood: string | null }
  | { kind: 'ask'; titleKind: 'film' | 'series'; id: string; mood: string | null }
  | { kind: 'requests'; mood: string | null }
  | { kind: 'calendar'; mood: string | null }
  | { kind: 'music'; view: ListenedView; mood: string | null }
  | { kind: 'nowPlaying'; mood: string | null }
  | { kind: 'book'; bookId: string; mood: string | null }
  | { kind: 'bookSeries'; name: string; mood: string | null }
  | { kind: 'podcast'; showKey: string; mood: string | null }
  | { kind: 'listening'; mood: string | null }
  | { kind: 'live'; channelId: string; startsOn?: LiveRecording }
  | {
      kind: 'play';
      mediaId: string;
      startSeconds: number;
      carriedOn: number;
      invitedTo?: string;
      subtitleLanguage?: string;
      audioLanguage?: string;
      startedFrom?: string;
      shuffled?: readonly string[];
    };

export type { Place };
