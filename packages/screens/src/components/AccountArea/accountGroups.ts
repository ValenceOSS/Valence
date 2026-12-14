import {
  Bell as BellIcon,
  Broadcast as BroadcastIcon,
  EyeOff as EyeOffIcon,
  History as HistoryIcon,
  Home as HomeIcon,
  LaptopSmartphone as LaptopSmartphoneIcon,
  Link as LinkIcon,
  Palette as PaletteIcon,
  Play as PlayIcon,
  Puzzle as PuzzleIcon,
  ShieldCheck as ShieldCheckIcon,
  UserPen as UserPenIcon,
  Users as UsersIcon,
} from '@keyline-icons/react/duotone';
import {
  Bell as BellFilledIcon,
  Broadcast as BroadcastFilledIcon,
  EyeOff as EyeOffFilledIcon,
  History as HistoryFilledIcon,
  Home as HomeFilledIcon,
  LaptopSmartphone as LaptopSmartphoneFilledIcon,
  Link as LinkFilledIcon,
  Palette as PaletteFilledIcon,
  Play as PlayFilledIcon,
  Puzzle as PuzzleFilledIcon,
  ShieldCheck as ShieldCheckFilledIcon,
  UserPen as UserPenFilledIcon,
  Users as UsersFilledIcon,
} from '@keyline-icons/react/fill';
import type { SidebarGroupData } from '@ValenceUI/Sidebar.types';
import { say } from '@ValenceI18n/say';
import type { PluginAccountPage } from './AccountArea.types';

/**
 * The pages of somebody's account in the groups they are listed in, leaving out the ones this
 * account, this server or this client has no use for.
 *
 * @param asked - Who is asking and where: whether they own the account, whether it is the shared
 *   demo, whether Discord can be shown, whether this is the desktop app, and the pages plugins add.
 * @returns The groups, each with at least one page.
 */
const accountGroups = (asked: {
  isOwner: boolean;
  isDemo: boolean;
  showsDiscord: boolean;
  isOnTheDesktop: boolean;
  pluginPages: readonly PluginAccountPage[];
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
                label: say('common.notifications'),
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
              },
            ]
          : []),
      ],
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
        { id: 'links', label: say('common.links'), icon: LinkIcon, activeIcon: LinkFilledIcon },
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
      label: say('common.plugins'),
      items: asked.pluginPages.map((page) => ({
        id: page.id,
        label: page.label,
        icon: PuzzleIcon,
        activeIcon: PuzzleFilledIcon,
      })),
    },
  ].filter((group) => group.items.length > 0);

export { accountGroups };
