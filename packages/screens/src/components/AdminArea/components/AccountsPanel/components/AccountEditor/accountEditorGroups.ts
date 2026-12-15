import {
  Folders as FoldersIcon,
  Gauge as GaugeIcon,
  LaptopSmartphone as LaptopSmartphoneIcon,
  ShieldCheck as ShieldCheckIcon,
  ShieldUser as ShieldUserIcon,
  UserPen as UserPenIcon,
  Users as UsersIcon,
} from '@keyline-icons/react/duotone';
import {
  Folders as FoldersFilledIcon,
  Gauge as GaugeFilledIcon,
  LaptopSmartphone as LaptopSmartphoneFilledIcon,
  ShieldCheck as ShieldCheckFilledIcon,
  ShieldUser as ShieldUserFilledIcon,
  UserPen as UserPenFilledIcon,
  Users as UsersFilledIcon,
} from '@keyline-icons/react/fill';
import { say } from '@ValenceI18n/say';
import type { SidebarGroupData } from '@ValenceUI/Sidebar.types';

/**
 * The pages of somebody else's account in the groups an administrator finds them in, laid out as
 * that person's own account lists theirs, leaving out the ones the administrator may not use.
 *
 * @param may - Whether the administrator may manage accounts, which reaches their devices, and
 *   whether they may give roles.
 * @returns The groups, each with at least one page.
 */
const accountEditorGroups = (may: {
  manageAccounts: boolean;
  giveRoles: boolean;
}): SidebarGroupData[] => [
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
    label: say('common.signInAndDevices'),
    items: [
      {
        id: 'profiles',
        label: say('common.profiles'),
        icon: UsersIcon,
        activeIcon: UsersFilledIcon,
      },
      {
        id: 'signIn',
        label: say('common.security'),
        icon: ShieldCheckIcon,
        activeIcon: ShieldCheckFilledIcon,
      },
      ...(may.manageAccounts
        ? [
            {
              id: 'devices',
              label: say('common.devices'),
              icon: LaptopSmartphoneIcon,
              activeIcon: LaptopSmartphoneFilledIcon,
            },
          ]
        : []),
    ],
  },
  {
    label: say('common.access'),
    items: [
      {
        id: 'libraries',
        label: say('common.libraries'),
        icon: FoldersIcon,
        activeIcon: FoldersFilledIcon,
      },
      ...(may.giveRoles
        ? [
            {
              id: 'roles',
              label: say('common.roles'),
              icon: ShieldUserIcon,
              activeIcon: ShieldUserFilledIcon,
            },
          ]
        : []),
      {
        id: 'streaming',
        label: say('client.admin.groupPermissions.streaming'),
        icon: GaugeIcon,
        activeIcon: GaugeFilledIcon,
      },
    ],
  },
];

export { accountEditorGroups };
