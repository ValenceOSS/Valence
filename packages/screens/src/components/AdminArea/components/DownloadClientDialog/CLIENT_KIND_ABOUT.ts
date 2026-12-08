import type { BuiltInClientKind } from '@ValenceContracts/schemas/DownloadClient';
import { say } from '@ValenceI18n/say';

const CLIENT_KIND_ABOUT: Readonly<Record<BuiltInClientKind, string>> = {
  qbittorrent: say('screens.adminArea.downloadClientDialog.aboutQbittorrent'),
  transmission: say('screens.adminArea.downloadClientDialog.aboutTransmission'),
  sabnzbd: say('screens.adminArea.downloadClientDialog.aboutSabnzbd'),
  nzbget: say('screens.adminArea.downloadClientDialog.aboutNzbget'),
  direct: say('screens.adminArea.downloadClientDialog.aboutDirect'),
};

export { CLIENT_KIND_ABOUT };
