import { MessageError } from '@ValenceI18n/MessageError';
import { toMessage } from '@ValenceI18n/toMessage';

class SelectorMiss extends MessageError {
  public constructor(what: string | null) {
    super(
      what === null
        ? toMessage('requests.cardigann.nothingMatchedAnyCase')
        : toMessage('requests.cardigann.nothingMatched', { what }),
    );
    this.name = 'SelectorMiss';
  }
}

export { SelectorMiss };
