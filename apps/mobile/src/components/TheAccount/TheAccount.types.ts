import type { TheDownloadsProps } from '@ValenceMobile/components/TheDownloads/TheDownloads.types';
import type { AskedProps } from '@ValenceMobile/components/TheSearch/components/Asked/Asked.types';
import type { TheNotificationsProps } from '@ValenceMobile/components/TheNotifications/TheNotifications.types';

type TheAccountProps = {
  onOut: () => void;
  onElsewhere: () => void;
  onWatchHeld: TheDownloadsProps['onWatch'];
  onPlaying: NonNullable<TheDownloadsProps['onPlaying']>;
  onAsk?: AskedProps['onAsk'];
  onOpenPage: TheNotificationsProps['onOpen'];
  onJoin: TheNotificationsProps['onJoin'];
  onBack: () => void;
  onWatch: (mediaId: string, startSeconds: number) => void;
  onRead: (bookId: string) => void;
};

export type { TheAccountProps };
