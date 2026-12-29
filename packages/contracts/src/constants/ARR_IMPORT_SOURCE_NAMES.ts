import type { ArrImportSourceKind } from '@ValenceContracts/schemas/ArrImport';
import { t } from '@ValenceI18n/t';

const ARR_IMPORT_SOURCE_NAMES: Readonly<Record<ArrImportSourceKind, string>> = {
  radarr: t('common.radarr'),
  sonarr: t('common.sonarr'),
  lidarr: t('common.lidarr'),
  prowlarr: t('common.prowlarr'),
  overseerr: t('common.overseerr'),
  jellyseerr: t('common.jellyseerr'),
};

export { ARR_IMPORT_SOURCE_NAMES };
