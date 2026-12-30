import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';
import type { Pause } from '@ValenceRequests/indexers/Pause';
import { MessageError } from '@ValenceI18n/MessageError';
import type { Message } from '@ValenceI18n/MessageSchema';

class IndexerFailure extends MessageError {
  public readonly problemCode: ProblemCode | null;

  public readonly pause: Pause | null;

  public constructor(
    said: Message,
    problemCode: ProblemCode | null = null,
    pause: Pause | null = null,
  ) {
    super(said);
    this.name = 'IndexerFailure';
    this.problemCode = problemCode;
    this.pause = pause;
  }
}

export { IndexerFailure };
