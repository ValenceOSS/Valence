import type { Said } from '@ValenceI18n/SaidSchema';
import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';

type NotSent = { refused: Said; problemCode: ProblemCode | null; isTheRelease: boolean };

export type { NotSent };
