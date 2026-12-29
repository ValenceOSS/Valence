import type { MessageValues } from './MessageSchema';

type RefusalBody = { error: string; code: string | null; values: MessageValues };

export type { RefusalBody };
