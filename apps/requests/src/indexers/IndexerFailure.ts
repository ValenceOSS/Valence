import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';
import type { Pause } from '@ValenceRequests/indexers/Pause';
import { SaidError } from '@ValenceI18n/SaidError';
import type { Said } from '@ValenceI18n/SaidSchema';

class IndexerFailure extends SaidError {
  public readonly problemCode: ProblemCode | null;

  public readonly pause: Pause | null;

  public constructor(
    said: Said,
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
