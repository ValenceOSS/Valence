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
import type { SidebarGroupData } from '@ValenceLabs/core/components/Sidebar/Sidebar.types';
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
      id: 'account',
      items: [
        {
          value: 'profile',
          label: say('common.profile'),
          icon: UserPenIcon,
          activeIcon: UserPenFilledIcon,
        },
        ...(asked.listsDownloads
          ? [
              {
                value: 'downloads',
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
                value: 'requests',
                label: say('common.requests'),
                icon: MessageSquarePlusIcon,
                activeIcon: MessageSquarePlusFilledIcon,
                count: asked.counts.requests,
              },
            ]
          : []),
        {
          value: 'inbox',
          label: say('common.notifications'),
          icon: InboxIcon,
          activeIcon: InboxFilledIcon,
          count: asked.counts.unread,
        },
      ],
    },
    {
      id: 'preferences',
      label: say('common.preferences'),
      items: [
        {
          value: 'appearance',
          label: say('common.appearance'),
          icon: PaletteIcon,
          activeIcon: PaletteFilledIcon,
        },
        {
          value: 'watching',
          label: say('common.playback'),
          icon: PlayIcon,
          activeIcon: PlayFilledIcon,
        },
        {
          value: 'home',
          label: say('common.homePage'),
          icon: HomeIcon,
          activeIcon: HomeFilledIcon,
        },
        ...(asked.isOnTheDesktop
          ? [
              {
                value: 'notifications',
                label: say('screens.accountArea.profileSettings.desktopNotifications'),
                icon: BellIcon,
                activeIcon: BellFilledIcon,
              },
            ]
          : []),
        ...(asked.showsDiscord
          ? [
              {
                value: 'discord',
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
      id: 'signing-in',
      label: say('common.signInAndDevices'),
      items: asked.isOwner
        ? [
            ...(asked.isDemo
              ? []
              : [
                  {
                    value: 'profiles',
                    label: say('common.profiles'),
                    icon: UsersIcon,
                    activeIcon: UsersFilledIcon,
                  },
                ]),
            {
              value: 'security',
              label: say('common.security'),
              icon: ShieldCheckIcon,
              activeIcon: ShieldCheckFilledIcon,
            },
            ...(asked.isDemo
              ? []
              : [
                  {
                    value: 'devices',
                    label: say('common.devices'),
                    icon: LaptopSmartphoneIcon,
                    activeIcon: LaptopSmartphoneFilledIcon,
                  },
                ]),
          ]
        : [],
    },
    {
      id: 'watching-and-sharing',
      label: say('common.watchingAndSharing'),
      items: [
        {
          value: 'history',
          label: say('common.history'),
          icon: HistoryIcon,
          activeIcon: HistoryFilledIcon,
        },
        {
          value: 'hidden',
          label: say('common.hidden'),
          icon: EyeOffIcon,
          activeIcon: EyeOffFilledIcon,
        },
        ...(asked.mayShareLinks === false
          ? []
          : [
              {
                value: 'links',
                label: say('common.sharedLinks'),
                icon: LinkIcon,
                activeIcon: LinkFilledIcon,
              },
            ]),
      ],
    },
    {
      id: 'plugins',
      label: say('common.plugins'),
      items: asked.pluginPages.map((page) => ({
        value: page.id,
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
                !SETTINGS_PAGES.has(item.value) &&
                !asked.pluginPages.some((page) => page.id === item.value),
            )
          : group.items,
    }))
    .filter((group) => group.items.length > 0);

export { accountGroups };
