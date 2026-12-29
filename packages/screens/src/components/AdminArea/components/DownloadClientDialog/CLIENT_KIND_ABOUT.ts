import type { BuiltInClientKind } from '@ValenceContracts/schemas/DownloadClient';
import { t } from '@ValenceI18n/t';

const CLIENT_KIND_ABOUT: Readonly<Record<BuiltInClientKind, string>> = {
  qbittorrent: t('screens.adminArea.downloadClientDialog.aboutQbittorrent'),
  transmission: t('screens.adminArea.downloadClientDialog.aboutTransmission'),
  sabnzbd: t('screens.adminArea.downloadClientDialog.aboutSabnzbd'),
  nzbget: t('screens.adminArea.downloadClientDialog.aboutNzbget'),
  direct: t('screens.adminArea.downloadClientDialog.aboutDirect'),
};

export { CLIENT_KIND_ABOUT };
