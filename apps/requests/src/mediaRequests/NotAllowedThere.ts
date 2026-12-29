import { MessageError } from '@ValenceI18n/MessageError';
import { toMessage } from '@ValenceI18n/toMessage';

class NotAllowedThere extends MessageError {
  public constructor(folder: string, runningAs: string) {
    super(
      toMessage('requests.mediaRequests.notAllowedThere.theRequestsServiceRunningAsRunningAs', {
        runningAs,
        folder,
      }),
    );
    this.name = 'NotAllowedThere';
  }
}

export { NotAllowedThere };
