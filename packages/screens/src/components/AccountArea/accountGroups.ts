import {
  Bell as BellIcon,
  Broadcast as BroadcastIcon,
  Download as DownloadIcon,
  EyeOff as EyeOffIcon,
  History as HistoryIcon,
  Home as HomeIcon,
  Inbox as InboxIcon,
  LaptopSmartphone as LaptopSmartphoneIcon,
  Link as LinkIcon,
  MessageSquarePlus as MessageSquarePlusIcon,
  Palette as PaletteIcon,
  Play as PlayIcon,
  Settings as SettingsIcon,
  ShieldCheck as ShieldCheckIcon,
  UserPen as UserPenIcon,
  Users as UsersIcon,
} from '@keyline-icons/react/duotone';
import {
  Bell as BellFilledIcon,
  Broadcast as BroadcastFilledIcon,
  Download as DownloadFilledIcon,
  EyeOff as EyeOffFilledIcon,
  History as HistoryFilledIcon,
  Home as HomeFilledIcon,
  Inbox as InboxFilledIcon,
  LaptopSmartphone as LaptopSmartphoneFilledIcon,
  Link as LinkFilledIcon,
  MessageSquarePlus as MessageSquarePlusFilledIcon,
  Palette as PaletteFilledIcon,
  Play as PlayFilledIcon,
  Settings as SettingsFilledIcon,
  ShieldCheck as ShieldCheckFilledIcon,
  UserPen as UserPenFilledIcon,
  Users as UsersFilledIcon,
} from '@keyline-icons/react/fill';
import type { SidebarGroupData } from '@ValenceUI/Sidebar.types';
import { glyphFor } from '@ValenceSDK/surface/glyphFor';
import { PLUGIN_PAGE_ICONS } from '@ValenceScreens/components/AccountArea/PLUGIN_PAGE_ICONS';
import { PLUGIN_PAGE_ACTIVE_ICONS } from '@ValenceScreens/components/AccountArea/PLUGIN_PAGE_ACTIVE_ICONS';
import { say } from '@ValenceI18n/say';
import type { PluginAccountPage } from './AccountArea.types';

const SETTINGS_PAGES: ReadonlySet<string> = new Set([
  'profile',
  'appearance',
  'watching',
  'home',
  'notifications',
  'discord',
  'hidden',
]);

/**
 * The pages of somebody's account in the groups they are listed in, leaving out the ones this
 * account, this server or this client has no use for. Their downloads, requests and notifications
 * come straight after the profile, as on the phone, each with how many are waiting.
 *
 * @param asked - Who is asking and where: whether they own the account, whether it is the shared
 *   demo, whether Discord can be shown, whether this is the desktop app, whether to list downloads, whether they may request,
 *   whether they may share links, which a child's profile may not, the pages plugins add, and how many downloads, requests still coming and unread notifications
 *   they have.
 * @returns The groups, each with at least one page.
 */
const accountGroups = (asked: {
  isOwner: boolean;
  isDemo: boolean;
  showsDiscord: boolean;
  isOnTheDesktop: boolean;
  listsDownloads: boolean;
  mayRequest: boolean;
  mayChangeSettings?: boolean;
  mayShareLinks?: boolean;
  pluginPages: readonly PluginAccountPage[];
  counts: { downloads: number; requests: number; unread: number };
}): SidebarGroupData[] =>
  [
    {
      items: [
        {
          id: 'profile',
          label: say('common.profile'),
          icon: UserPenIcon,
          activeIcon: UserPenFilledIcon,
        },
        ...(asked.listsDownloads
          ? [
              {
                id: 'downloads',
                label: say('common.downloads'),
                icon: DownloadIcon,
                activeIcon: DownloadFilledIcon,
                count: asked.counts.downloads,
              },
            ]
          : []),
        ...(asked.mayRequest
          ? [
              {
                id: 'requests',
                label: say('common.requests'),
                icon: MessageSquarePlusIcon,
                activeIcon: MessageSquarePlusFilledIcon,
                count: asked.counts.requests,
              },
            ]
          : []),
        {
          id: 'inbox',
          label: say('common.notifications'),
          icon: InboxIcon,
          activeIcon: InboxFilledIcon,
          count: asked.counts.unread,
        },
      ],
    },
    {
      label: say('common.preferences'),
      items: [
        {
          id: 'appearance',
          label: say('common.appearance'),
          icon: PaletteIcon,
          activeIcon: PaletteFilledIcon,
        },
        {
          id: 'watching',
          label: say('common.playback'),
          icon: PlayIcon,
          activeIcon: PlayFilledIcon,
        },
        { id: 'home', label: say('common.homePage'), icon: HomeIcon, activeIcon: HomeFilledIcon },
        ...(asked.isOnTheDesktop
          ? [
              {
                id: 'notifications',
                label: say('screens.accountArea.profileSettings.desktopNotifications'),
                icon: BellIcon,
                activeIcon: BellFilledIcon,
              },
            ]
          : []),
        ...(asked.showsDiscord
          ? [
              {
                id: 'discord',
                label: say('screens.adminArea.webhookFields.discord'),
                icon: BroadcastIcon,
                activeIcon: BroadcastFilledIcon,
                brand: 'discord' as const,
              },
            ]
          : []),
      ],
    },
    {
      label: say('common.signInAndDevices'),
      items: asked.isOwner
        ? [
            ...(asked.isDemo
              ? []
              : [
                  {
                    id: 'profiles',
                    label: say('common.profiles'),
                    icon: UsersIcon,
                    activeIcon: UsersFilledIcon,
                  },
                ]),
            {
              id: 'security',
              label: say('common.security'),
              icon: ShieldCheckIcon,
              activeIcon: ShieldCheckFilledIcon,
            },
            ...(asked.isDemo
              ? []
              : [
                  {
                    id: 'devices',
                    label: say('common.devices'),
                    icon: LaptopSmartphoneIcon,
                    activeIcon: LaptopSmartphoneFilledIcon,
                  },
                ]),
          ]
        : [],
    },
    {
      label: say('common.watchingAndSharing'),
      items: [
        {
          id: 'history',
          label: say('common.history'),
          icon: HistoryIcon,
          activeIcon: HistoryFilledIcon,
        },
        {
          id: 'hidden',
          label: say('common.hidden'),
          icon: EyeOffIcon,
          activeIcon: EyeOffFilledIcon,
        },
        ...(asked.mayShareLinks === false
          ? []
          : [
              {
                id: 'links',
                label: say('common.sharedLinks'),
                icon: LinkIcon,
                activeIcon: LinkFilledIcon,
              },
            ]),
      ],
    },
    {
      label: say('common.plugins'),
      items: asked.pluginPages.map((page) => ({
        id: page.id,
        label: page.label,
        icon: page.icon === null ? SettingsIcon : glyphFor(PLUGIN_PAGE_ICONS, page.icon),
        activeIcon:
          page.icon === null ? SettingsFilledIcon : glyphFor(PLUGIN_PAGE_ACTIVE_ICONS, page.icon),
      })),
    },
  ]
    .map((group) => ({
      ...group,
      items:
        asked.mayChangeSettings === false
          ? group.items.filter(
              (item) =>
                !SETTINGS_PAGES.has(item.id) &&
                !asked.pluginPages.some((page) => page.id === item.id),
            )
          : group.items,
    }))
    .filter((group) => group.items.length > 0);

export { accountGroups };
