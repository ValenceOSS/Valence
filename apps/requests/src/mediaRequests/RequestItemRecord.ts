import type { RequestItem } from '@ValenceContracts/schemas/MediaRequest';
import type { ReleaseIdentity } from '@ValenceRequests/mediaRequests/ReleaseIdentity';
import type { BulkRecordStore } from '@ValenceRequests/stores/BulkRecordStore';
import type { RecordStore } from '@ValenceRequests/stores/RecordStore';

type RequestItemRecord = RequestItem & {
  requestId: string;
  indexerId: string | null;
  filedTitle: string | null;
  releaseName?: string | null;
  filedScore: number | null;
  attempts: number;
  isPickedByHand: boolean;
  missingFrom?: ReleaseIdentity[];
};

type RequestItemStore = RecordStore<RequestItemRecord> &
  BulkRecordStore<RequestItemRecord> & {
    listOf?: (requestId: string) => Promise<RequestItemRecord[]>;
  };

export type { RequestItemRecord, RequestItemStore };
