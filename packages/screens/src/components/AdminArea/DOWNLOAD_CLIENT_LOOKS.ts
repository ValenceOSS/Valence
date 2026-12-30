import {
  Link as LinkIcon,
  PackageArrowDown as PackageArrowDownIcon,
  Plug as PlugIcon,
} from '@keyline-icons/react/fill';
import type { DownloadClientKind } from '@ValenceContracts/schemas/DownloadClient';
import type { BrandMarkName } from '@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types';
import type { IconGlyph } from '@ValenceLabs/core/components/Icon/Icon.types';
import { t } from '@ValenceI18n/t';

const DOWNLOAD_CLIENT_LOOKS: Readonly<
  Record<
    DownloadClientKind,
    { label: string; icon: IconGlyph | BrandMarkName; colour: string | null }
  >
> = {
  qbittorrent: {
    label: t('screens.downloadClientDialog.readDownloadClientForm.qBittorrent'),
    icon: 'qbittorrent',
    colour: '#2f67ba',
  },
  transmission: { label: t('common.transmission'), icon: 'transmission', colour: '#d70008' },
  sabnzbd: {
    label: t('screens.downloadClientDialog.readDownloadClientForm.sABnzbd'),
    icon: PackageArrowDownIcon,
    colour: 'var(--color-highlight)',
  },
  nzbget: {
    label: t('screens.downloadClientDialog.readDownloadClientForm.nZBGet'),
    icon: PackageArrowDownIcon,
    colour: 'var(--color-success)',
  },
  direct: {
    label: t('screens.downloadClientDialog.readDownloadClientForm.directDownloads'),
    icon: LinkIcon,
    colour: 'var(--color-busy)',
  },
  plugin: { label: t('common.plugin'), icon: PlugIcon, colour: null },
};

export { DOWNLOAD_CLIENT_LOOKS };
