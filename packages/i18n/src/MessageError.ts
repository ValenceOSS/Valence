import type { Message } from "./MessageSchema";

class MessageError extends Error {
  public readonly translatable: Message;

  public constructor(translatable: Message) {
    super(translatable.message);
    this.name = "MessageError";
    this.translatable = translatable;
  }
}

export { MessageError };
