import { LogOut as LogOutFilledIcon } from '@keyline-icons/react/fill';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { Icon } from '@ValenceUI/Icon';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import type { ReadDevice } from '@ValenceContracts/schemas/SignedInDevice';
import type { DataTableColumn } from '@ValenceUI/DataTable.types';
import { DeviceIdentity } from '@ValenceScreens/components/DeviceIdentity/DeviceIdentity';
import { namesOfSignedInDevice } from '@ValenceClient/account/namesOfSignedInDevice';
import { say } from '@ValenceI18n/say';

type DeviceActions<Row> = {
  onEnd: ((device: Row) => void) | null;
};

/**
 * The columns of an administrator's list of where somebody's account is signed in: the device, what
 * it reaches Valence through and where it was, when it was last used, when it signed in, and a menu
 * to sign it out. The device this list is open on is marked, and cannot be signed out from it; one
 * in use right now says so in place of when it was last used.
 *
 * @param actions - Told which device somebody asked to sign out, or nothing where nobody may.
 * @returns The columns.
 */
const deviceColumns = <Row extends ReadDevice>({
  onEnd,
}: DeviceActions<Row>): DataTableColumn<Row>[] => [
  {
    id: 'name',
    header: say('common.device'),
    accessorFn: (device) => namesOfSignedInDevice(device).device,
    cell: ({ row }) => <DeviceIdentity device={row.original} />,
  },
  {
    id: 'lastActive',
    header: say('common.lastActive'),
    accessorFn: (device) => device.lastActiveAt ?? device.signedInAt,
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-xs text-text-muted">
        {row.original.isActiveNow
          ? say('screens.adminArea.overviewPanel.activeNow')
          : (saidWhen(row.original.lastActiveAt ?? row.original.signedInAt) ?? '—')}
      </span>
    ),
  },
  {
    id: 'signedIn',
    meta: { hidesOnPhones: true },
    header: say('common.signedIn'),
    accessorFn: (device) => device.signedInAt,
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-xs text-text-muted">
        {saidWhen(row.original.signedInAt) ?? '—'}
      </span>
    ),
  },
  ...(onEnd === null
    ? []
    : [
        {
          id: 'act',
          header: '',
          enableSorting: false,
          cell: ({ row }) =>
            row.original.isCurrent ? null : (
              <span className="flex justify-end">
                <ActionMenu
                  label={say('common.actionsForName', {
                    name: namesOfSignedInDevice(row.original).device,
                  })}
                  groups={[
                    {
                      items: [
                        {
                          id: 'end',
                          label: say('common.signThisOut'),
                          icon: <Icon of={LogOutFilledIcon} size={15} />,
                          isDestructive: true,
                          onChoose: () => {
                            onEnd(row.original);
                          },
                        },
                      ],
                    },
                  ]}
                />
              </span>
            ),
        } satisfies DataTableColumn<Row>,
      ]),
];

export { deviceColumns };
