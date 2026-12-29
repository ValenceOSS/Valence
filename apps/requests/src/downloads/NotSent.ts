import type { Message } from '@ValenceI18n/MessageSchema';
import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';

type NotSent = { refused: Message; problemCode: ProblemCode | null; isTheRelease: boolean };

export type { NotSent };
