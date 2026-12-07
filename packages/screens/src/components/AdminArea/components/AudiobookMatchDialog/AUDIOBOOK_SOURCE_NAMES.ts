import type { AudiobookSource } from '@ValenceContracts/schemas/AudiobookMatch';
import { say } from '@ValenceI18n/say';

const AUDIOBOOK_SOURCE_NAMES: Readonly<Record<AudiobookSource, () => string>> = {
  audible: () => say('screens.adminArea.audiobookMatchDialog.audible'),
  hardcover: () => say('screens.adminArea.onlineServicesCard.hardcover'),
};

export { AUDIOBOOK_SOURCE_NAMES };
