import { MessageError } from "@ValenceI18n/MessageError";
import type { Message } from "@ValenceI18n/MessageSchema";
import type { PlaybackProblem } from "@ValenceContracts/schemas/PlaybackProblem";

class StreamRefusal extends MessageError {
  readonly problem: PlaybackProblem;

  /**
   * Says why a streamed film could not be played, in words and as the problem a player shows.
   *
   * @param said - Why, in words.
   * @param problem - The problem a player shows for it.
   */
  constructor(said: Message, problem: PlaybackProblem) {
    super(said);
    this.name = "StreamRefusal";
    this.problem = problem;
  }
}

export { StreamRefusal };
