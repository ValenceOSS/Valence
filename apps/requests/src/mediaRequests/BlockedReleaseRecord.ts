import type { Message } from '@ValenceI18n/MessageSchema';
import type { RecordStore } from '@ValenceRequests/stores/RecordStore';

type BlockedReleaseRecord = {
  id: string;
  requestId: string;
  title: string;
  infoHash: string | null;
  indexerId: string | null;
  reason: Message;
  at: string;
};

type BlockedReleaseStore = RecordStore<BlockedReleaseRecord>;

export type { BlockedReleaseRecord, BlockedReleaseStore };
