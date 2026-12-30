import type { Message } from '@ValenceI18n/MessageSchema';

type UnreadableExplainer = {
  accessProblemOf?: (path: string) => Promise<Message | null>;
  problemOfUnreadablePath?: (path: string) => Promise<Message>;
};

export type { UnreadableExplainer };
