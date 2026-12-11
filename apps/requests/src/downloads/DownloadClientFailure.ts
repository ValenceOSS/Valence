import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';
import { SaidError } from '@ValenceI18n/SaidError';
import type { Said } from '@ValenceI18n/SaidSchema';

class DownloadClientFailure extends SaidError {
  public readonly problemCode: ProblemCode | null;

  public readonly isTheRelease: boolean;

  public constructor(said: Said, problemCode: ProblemCode | null = null, isTheRelease = false) {
    super(said);
    this.name = 'DownloadClientFailure';
    this.problemCode = problemCode;
    this.isTheRelease = isTheRelease;
  }
}

export { DownloadClientFailure };
