import type { ProblemCode } from "@ValenceContracts/schemas/ProblemCode";
import { MessageError } from "@ValenceI18n/MessageError";
import type { Message } from "@ValenceI18n/MessageSchema";

class ArrAppFailure extends MessageError {
  public readonly problemCode: ProblemCode | null;

  public readonly status: number | null;

  public constructor(
    said: Message,
    problemCode: ProblemCode | null = null,
    status: number | null = null,
  ) {
    super(said);
    this.name = "ArrAppFailure";
    this.problemCode = problemCode;
    this.status = status;
  }
}

export { ArrAppFailure };
