import {
  Activity as ActivityIcon,
  Archive as ArchiveIcon,
  Bell as BellIcon,
  Broadcast as BroadcastIcon,
  ChartColumn as ChartColumnIcon,
  CircleArrowDown as CircleArrowDownIcon,
  Cloud as CloudIcon,
  ClipboardList as ClipboardListIcon,
  Download as DownloadIcon,
  Folders as FoldersIcon,
  Globe as GlobeIcon,
  GlobeSearch as GlobeSearchIcon,
  History as HistoryIcon,
  LayoutDashboard as LayoutDashboardIcon,
  Link as LinkIcon,
  Mail as MailIcon,
  Podium as PodiumIcon,
  Puzzle as PuzzleIcon,
  Settings as SettingsIcon,
  ShieldUser as ShieldUserIcon,
  Subtitles as SubtitlesIcon,
  Tape as TapeIcon,
  Terminal as TerminalIcon,
  Truck as TruckIcon,
  Users as UsersIcon,
  Video as VideoIcon,
  Webhook as WebhookIcon,
} from '@keyline-icons/react/duotone';
import {
  Activity as ActivityFilledIcon,
  Archive as ArchiveFilledIcon,
  Bell as BellFilledIcon,
  Broadcast as BroadcastFilledIcon,
  ChartColumn as ChartColumnFilledIcon,
  CircleArrowDown as CircleArrowDownFilledIcon,
  Cloud as CloudFilledIcon,
  ClipboardList as ClipboardListFilledIcon,
  Download as DownloadFilledIcon,
  Folders as FoldersFilledIcon,
  Globe as GlobeFilledIcon,
  GlobeSearch as GlobeSearchFilledIcon,
  History as HistoryFilledIcon,
  LayoutDashboard as LayoutDashboardFilledIcon,
  Link as LinkFilledIcon,
  Mail as MailFilledIcon,
  Podium as PodiumFilledIcon,
  Puzzle as PuzzleFilledIcon,
  Settings as SettingsFilledIcon,
  ShieldUser as ShieldUserFilledIcon,
  Subtitles as SubtitlesFilledIcon,
  Tape as TapeFilledIcon,
  Terminal as TerminalFilledIcon,
  Truck as TruckFilledIcon,
  Users as UsersFilledIcon,
  Video as VideoFilledIcon,
  Webhook as WebhookFilledIcon,
} from '@keyline-icons/react/fill';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { t } from '@ValenceI18n/t';

const ADMIN_SECTIONS = [
  {
    id: 'main',
    isFoldedAtFirst: false,
    label: null,
    items: [
      {
        id: 'overview',
        label: t('screens.adminArea.adminSections.overview'),
        icon: LayoutDashboardIcon,
        activeIcon: LayoutDashboardFilledIcon,
      },
    ],
  },
  {
    id: 'activity',
    isFoldedAtFirst: false,
    label: t('screens.adminArea.adminSections.activity'),
    items: [
      {
        id: 'activity',
        label: t('common.sessions'),
        icon: ActivityIcon,
        activeIcon: ActivityFilledIcon,
      },
      { id: 'shares', label: t('common.links'), icon: LinkIcon, activeIcon: LinkFilledIcon },
      {
        id: 'statistics',
        label: t('common.statistics'),
        icon: ChartColumnIcon,
        activeIcon: ChartColumnFilledIcon,
      },
      {
        id: 'jobs',
        label: t('common.jobsLogs'),
        icon: TerminalIcon,
        activeIcon: TerminalFilledIcon,
      },
      {
        id: 'audit',
        label: t('screens.adminArea.adminSections.auditLog'),
        icon: HistoryIcon,
        activeIcon: HistoryFilledIcon,
      },
    ],
  },
  {
    id: 'content',
    isFoldedAtFirst: false,
    label: t('screens.adminArea.adminSections.content'),
    items: [
      {
        id: 'libraries',
        label: t('common.libraries'),
        icon: FoldersIcon,
        activeIcon: FoldersFilledIcon,
      },
      { id: 'media', label: t('common.media'), icon: VideoIcon, activeIcon: VideoFilledIcon },
      { id: 'encoding', label: t('common.encoding'), icon: TapeIcon, activeIcon: TapeFilledIcon },
      {
        id: 'liveTv',
        label: t('common.liveTv'),
        icon: BroadcastIcon,
        activeIcon: BroadcastFilledIcon,
      },
    ],
  },
  {
    id: 'people',
    isFoldedAtFirst: false,
    label: t('common.people'),
    items: [
      {
        id: 'accounts',
        label: t('common.accounts'),
        icon: UsersIcon,
        activeIcon: UsersFilledIcon,
      },
      {
        id: 'roles',
        label: t('common.roles'),
        icon: ShieldUserIcon,
        activeIcon: ShieldUserFilledIcon,
      },
    ],
  },
  {
    id: 'requests',
    isFoldedAtFirst: false,
    label: t('common.requests'),
    items: [
      {
        id: 'requests',
        label: t('screens.adminArea.adminSections.overview'),
        icon: LayoutDashboardIcon,
        activeIcon: LayoutDashboardFilledIcon,
      },
      {
        id: 'catalogue',
        label: t('common.catalogue'),
        icon: ClipboardListIcon,
        activeIcon: ClipboardListFilledIcon,
      },
      {
        id: 'indexers',
        label: t('common.indexers'),
        icon: GlobeSearchIcon,
        activeIcon: GlobeSearchFilledIcon,
      },
      {
        id: 'profiles',
        label: t('screens.importWizard.arrImportStep.qualityProfiles'),
        icon: PodiumIcon,
        activeIcon: PodiumFilledIcon,
      },
      {
        id: 'downloads',
        label: t('common.downloads'),
        icon: DownloadIcon,
        activeIcon: DownloadFilledIcon,
      },
    ],
  },
  {
    id: 'system',
    isFoldedAtFirst: true,
    label: t('common.system'),
    items: [
      {
        id: 'settings',
        label: t('common.settings'),
        icon: SettingsIcon,
        activeIcon: SettingsFilledIcon,
      },
      {
        id: 'alerts',
        label: t('screens.adminArea.adminSections.alerts'),
        icon: BellIcon,
        activeIcon: BellFilledIcon,
      },
      { id: 'email', label: t('common.email'), icon: MailIcon, activeIcon: MailFilledIcon },
      {
        id: 'backups',
        label: t('screens.adminArea.adminSections.backups'),
        icon: ArchiveIcon,
        activeIcon: ArchiveFilledIcon,
      },
      {
        id: 'updates',
        label: t('screens.adminArea.adminSections.updates'),
        icon: CircleArrowDownIcon,
        activeIcon: CircleArrowDownFilledIcon,
      },
      {
        id: 'storage',
        label: t('screens.adminArea.storage'),
        icon: CloudIcon,
        activeIcon: CloudFilledIcon,
      },
      {
        id: 'subtitles',
        label: t('common.subtitles'),
        icon: SubtitlesIcon,
        activeIcon: SubtitlesFilledIcon,
      },
      {
        id: 'webhooks',
        label: t('common.webhooks'),
        icon: WebhookIcon,
        activeIcon: WebhookFilledIcon,
      },
      {
        id: 'linking',
        label: t('common.linkedServers'),
        icon: GlobeIcon,
        activeIcon: GlobeFilledIcon,
      },
      {
        id: 'plugins',
        label: t('common.plugins'),
        icon: PuzzleIcon,
        activeIcon: PuzzleFilledIcon,
      },
      {
        id: 'imports',
        label: t('screens.adminArea.adminSections.import'),
        icon: TruckIcon,
        activeIcon: TruckFilledIcon,
      },
    ],
  },
] as const;

type AdminPanelId = (typeof ADMIN_SECTIONS)[number]['items'][number]['id'];

const ADMIN_PANELS: readonly {
  id: AdminPanelId;
  label: string;
  icon: Glyph;
  activeIcon?: Glyph;
}[] = ADMIN_SECTIONS.flatMap((section) => [...section.items]);

export type { AdminPanelId };

export { ADMIN_SECTIONS, ADMIN_PANELS };
