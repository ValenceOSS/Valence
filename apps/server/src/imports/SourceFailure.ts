import { MessageError } from "@ValenceI18n/MessageError";
import type { Message } from "@ValenceI18n/MessageSchema";

class SourceFailure extends MessageError {
  public readonly status: number | null;

  public constructor(said: Message, status: number | null = null) {
    super(said);
    this.name = "SourceFailure";
    this.status = status;
  }
}

export { SourceFailure };
