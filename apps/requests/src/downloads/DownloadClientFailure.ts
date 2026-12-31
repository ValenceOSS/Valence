import type { ProblemCode } from "@ValenceContracts/schemas/ProblemCode";
import { MessageError } from "@ValenceI18n/MessageError";
import type { Message } from "@ValenceI18n/MessageSchema";

class DownloadClientFailure extends MessageError {
  public readonly problemCode: ProblemCode | null;

  public readonly isTheRelease: boolean;

  public constructor(said: Message, problemCode: ProblemCode | null = null, isTheRelease = false) {
    super(said);
    this.name = "DownloadClientFailure";
    this.problemCode = problemCode;
    this.isTheRelease = isTheRelease;
  }
}

export { DownloadClientFailure };
