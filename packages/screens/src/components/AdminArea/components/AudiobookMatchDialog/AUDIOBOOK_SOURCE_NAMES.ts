import type { AudiobookSource } from '@ValenceContracts/schemas/AudiobookMatch';
import { t } from '@ValenceI18n/t';

const AUDIOBOOK_SOURCE_NAMES: Readonly<Record<AudiobookSource, () => string>> = {
  audible: () => t('screens.adminArea.audiobookMatchDialog.audible'),
  hardcover: () => t('screens.adminArea.onlineServicesCard.hardcover'),
};

export { AUDIOBOOK_SOURCE_NAMES };
