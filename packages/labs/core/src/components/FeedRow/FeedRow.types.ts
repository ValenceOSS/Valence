import type { ReactNode } from 'react';

type FeedRowProps = {
  title: string;
  detail?: ReactNode | undefined;
  when?: string | undefined;
  media?: ReactNode | undefined;
  unread?: boolean | undefined;
  unreadLabel?: string | undefined;
  onPress: () => void;
};

export type { FeedRowProps };
