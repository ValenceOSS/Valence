import type { AnnouncementSeverity } from '@ValenceContracts/schemas/Announcement';

type AnnouncementNoticeProps = {
  severity: AnnouncementSeverity;
  text: string;
  onDismiss?: () => void;
  isPlaceholder?: boolean;
};

export type { AnnouncementNoticeProps };
