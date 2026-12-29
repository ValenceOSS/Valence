import type { MusicSourceKind } from '@ValenceContracts/schemas/MusicSources';
import { t } from '@ValenceI18n/t';

const MUSIC_SOURCE_NAMES: Record<MusicSourceKind, () => string> = {
  soulseek: () => t('screens.adminArea.releaseColumns.soulseek'),
  torrent: () => t('screens.adminArea.releaseColumns.torrent'),
  usenet: () => t('screens.adminArea.releaseColumns.usenet'),
};

export { MUSIC_SOURCE_NAMES };
