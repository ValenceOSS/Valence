import {
  Link as LinkIcon,
  PackageArrowDown as PackageArrowDownIcon,
  Plug as PlugIcon,
} from '@keyline-icons/react/fill';
import type { DownloadClientKind } from '@ValenceContracts/schemas/DownloadClient';
import type { BrandMarkName } from '@ValenceUI/BrandGlyph.types';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import { say } from '@ValenceI18n/say';

const DOWNLOAD_CLIENT_LOOKS: Readonly<
  Record<
    DownloadClientKind,
    { label: string; icon: IconGlyph | BrandMarkName; colour: string | null }
  >
> = {
  qbittorrent: {
    label: say('screens.downloadClientDialog.readDownloadClientForm.qBittorrent'),
    icon: 'qbittorrent',
    colour: '#2f67ba',
  },
  transmission: { label: say('common.transmission'), icon: 'transmission', colour: '#d70008' },
  sabnzbd: {
    label: say('screens.downloadClientDialog.readDownloadClientForm.sABnzbd'),
    icon: PackageArrowDownIcon,
    colour: 'var(--color-highlight)',
  },
  nzbget: {
    label: say('screens.downloadClientDialog.readDownloadClientForm.nZBGet'),
    icon: PackageArrowDownIcon,
    colour: 'var(--color-success)',
  },
  direct: {
    label: say('screens.downloadClientDialog.readDownloadClientForm.directDownloads'),
    icon: LinkIcon,
    colour: 'var(--color-busy)',
  },
  plugin: { label: say('common.plugin'), icon: PlugIcon, colour: null },
};

export { DOWNLOAD_CLIENT_LOOKS };
