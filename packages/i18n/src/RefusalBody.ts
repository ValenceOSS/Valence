import type { MessageValues } from "@ValenceI18n/MessageSchema";

type RefusalBody = { error: string; code: string | null; values: MessageValues };

export type { RefusalBody };
