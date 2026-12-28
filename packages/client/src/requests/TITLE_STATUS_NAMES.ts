import type { TitleStatus } from '@ValenceContracts/schemas/AdminCatalogue';
import { say } from '@ValenceI18n/say';

const TITLE_STATUS_NAMES: Readonly<Record<TitleStatus, string>> = {
  library: say('common.available'),
  downloading: say('common.downloading'),
  queued: say('common.waiting'),
  missing: say('common.notFound'),
  toApprove: say('client.requests.titleStatusNames.toApprove'),
  failed: say('common.failed'),
  gone: say('client.requests.titleStatusNames.filesMissing'),
  notFollowed: say('client.requests.titleStatusNames.notFollowed'),
};

export { TITLE_STATUS_NAMES };
