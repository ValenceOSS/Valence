import type { View } from 'react-native';
import type { CalendarEntry } from '@ValenceContracts/schemas/ReleaseCalendar';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { SessionUser } from '@ValenceContracts/schemas/Session';

type AccountProps = {
  user: SessionUser;
  onChangeServer: () => void;
  onOpenCalendarEntry: (entry: CalendarEntry) => void;
  onHistory: () => void;
  onOpenRequest: (request: MediaRequest) => void;
  onOpenNamed: (wanted: {
    kind: 'film' | 'show';
    mediaId: string;
    seriesId?: string | null;
  }) => void;
  upTo: View | null;
  onLanding: (row: View | null) => void;
  onCoverTheBar: (isCovering: boolean) => void;
  isShown: boolean;
};

export type { AccountProps };
