import type { Message } from '@ValenceI18n/MessageSchema';
import type { RequestLogEntry } from '@ValenceContracts/schemas/MediaRequest';
import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';

type RequestLogStore = {
  add: (requestId: string, message: Message, problemCode?: ProblemCode | null) => Promise<void>;
  list: (requestId: string) => Promise<RequestLogEntry[]>;
};

export type { RequestLogStore };
