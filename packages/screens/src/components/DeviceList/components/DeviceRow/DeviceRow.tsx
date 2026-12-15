import { LogOut as LogOutFilledIcon, PenLine as PenLineIcon } from '@keyline-icons/react/fill';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import { namesOfSignedInDevice } from '@ValenceClient/account/namesOfSignedInDevice';
import { DeviceIdentity } from '@ValenceScreens/components/DeviceIdentity/DeviceIdentity';
import type { DeviceRowProps } from './DeviceRow.types';
import { say } from '@ValenceI18n/say';

/**
 * One place this account is signed in: which device it is, when it was last used — on a badge of
 * its own while it is in use — and when it signed in, then a button to rename it and one to sign it
 * out, where either may be done.
 *
 * @param device - The sign-in.
 * @param onRename - Told the device should be renamed, or nothing where it may not be, which leaves
 *   room for no more than signing it out.
 * @param onEnd - Told the device should be signed out, or nothing where it may not be.
 */
const DeviceRow = ({ device, onRename, onEnd }: DeviceRowProps) => {
  const name = namesOfSignedInDevice(device).device;
  const lastActive = saidWhen(device.lastActiveAt ?? device.signedInAt);
  const signedIn = saidWhen(device.signedInAt);

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <span className="min-w-0">
        <DeviceIdentity device={device} size="md" hasMark={false} />
      </span>

      <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 ps-13 text-xs text-text-muted sm:col-start-2 sm:row-start-1 sm:flex-col sm:items-end sm:ps-0">
        {device.isActiveNow ? (
          <Badge size="sm" tone="success">
            {say('screens.adminArea.overviewPanel.activeNow')}
          </Badge>
        ) : (
          <span className="whitespace-nowrap text-text">
            {lastActive === null
              ? '—'
              : say('screens.accountArea.deviceList.lastActiveWhen', { when: lastActive })}
          </span>
        )}
        {signedIn === null ? null : (
          <span className="whitespace-nowrap">
            {say('screens.accountArea.deviceList.signedInWhen', { when: signedIn })}
          </span>
        )}
      </span>

      {onRename === null && onEnd === null ? null : (
        <span
          className={cn(
            'col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-0.5 sm:col-start-3',
            onRename === null ? 'w-8' : 'w-16',
          )}
        >
          {onRename === null ? null : (
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              label={say('common.renameName', { name })}
              onClick={() => {
                onRename(device);
              }}
            >
              <Icon of={PenLineIcon} size={16} />
            </Button>
          )}
          {onEnd === null || device.isCurrent ? null : (
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              label={say('common.signOutNamed', { name })}
              onClick={() => {
                onEnd(device);
              }}
            >
              <Icon of={LogOutFilledIcon} size={16} tone="danger" />
            </Button>
          )}
        </span>
      )}
    </li>
  );
};

DeviceRow.displayName = 'DeviceRow';

export { DeviceRow };
