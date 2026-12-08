import {
  ArrowDownUp as ArrowDownUpIcon,
  Link as LinkIcon,
  Newspaper as NewspaperIcon,
  PackageArrowDown as PackageArrowDownIcon,
  Share2 as Share2Icon,
} from '@keyline-icons/react/fill';
import type { BuiltInClientKind } from '@ValenceContracts/schemas/DownloadClient';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import { say } from '@ValenceI18n/say';

const CLIENT_KIND_LOOKS: Readonly<
  Record<BuiltInClientKind, { about: string; icon: IconGlyph; colour: string }>
> = {
  qbittorrent: {
    about: say('screens.adminArea.downloadClientDialog.aboutQbittorrent'),
    icon: Share2Icon,
    colour: 'var(--color-accent)',
  },
  transmission: {
    about: say('screens.adminArea.downloadClientDialog.aboutTransmission'),
    icon: ArrowDownUpIcon,
    colour: 'var(--color-danger)',
  },
  sabnzbd: {
    about: say('screens.adminArea.downloadClientDialog.aboutSabnzbd'),
    icon: NewspaperIcon,
    colour: 'var(--color-highlight)',
  },
  nzbget: {
    about: say('screens.adminArea.downloadClientDialog.aboutNzbget'),
    icon: PackageArrowDownIcon,
    colour: 'var(--color-success)',
  },
  direct: {
    about: say('screens.adminArea.downloadClientDialog.aboutDirect'),
    icon: LinkIcon,
    colour: 'var(--color-busy)',
  },
};

export { CLIENT_KIND_LOOKS };
