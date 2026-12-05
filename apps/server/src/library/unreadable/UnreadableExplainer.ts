import type { Said } from '@ValenceI18n/SaidSchema';

type UnreadableExplainer = {
  accessProblemOf?: (path: string) => Promise<Said | null>;
  problemOfUnreadablePath?: (path: string) => Promise<Said>;
};

export type { UnreadableExplainer };
