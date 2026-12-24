import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { MonitorSmartphone as DevicesIcon } from '@keyline-icons/react';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { List } from '@ValenceLabs/core/components/List/List';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ScrollArea } from '@ValenceLabs/core/components/ScrollArea/ScrollArea';
import { LogOut as LogOutFilledIcon } from '@keyline-icons/react/fill';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { DeviceRow } from './components/DeviceRow/DeviceRow';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import {
  endDevice,
  endOtherDevices,
  fetchDevices,
  renameDevice,
} from '@ValenceClient/account/fetchDevices';
import {
  endAccountSession,
  endAccountSessions,
  fetchAccountSessions,
} from '@ValenceClient/admin/fetchAccountSessions';
import type { DeviceListProps } from './DeviceList.types';
import { nameTheDevice } from '@ValenceCore/functions/nameTheDevice';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { namesOfSignedInDevice } from '@ValenceClient/account/namesOfSignedInDevice';
import { RenameDeviceDialog } from './components/RenameDeviceDialog/RenameDeviceDialog';
import type { Device } from '@ValenceClient/account/fetchDevices';
import { say } from '@ValenceI18n/say';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { sayCount } from '@ValenceI18n/sayCount';

type DeviceSource = {
  read: () => Promise<Device[]>;
  end: (deviceId: string) => Promise<string | null>;
  endTheRest: () => Promise<string | null>;
};

const OWN: DeviceSource = {
  read: fetchDevices,
  end: async (deviceId) =>
    (await endDevice(deviceId)) ? null : say('error.common.thatCouldNotBeDone'),
  endTheRest: async () =>
    (await endOtherDevices()) ? null : say('error.common.thatCouldNotBeDone'),
};

/**
 * Where an administrator reads another account's devices and signs them out.
 *
 * @param accountId - The account.
 * @returns Its devices, ending one, and ending every one, each answering why it could not be done.
 */
const devicesOf = (accountId: string): DeviceSource => ({
  read: () => fetchAccountSessions(accountId),
  end: async (deviceId) => (await endAccountSession(accountId, deviceId))?.message ?? null,
  endTheRest: async () => (await endAccountSessions(accountId))?.message ?? null,
});

/**
 * Everywhere an account is signed in — this device in a card of its own, every other in the
 * next, most recent first and all of them at once, the last card reaching the bottom of whatever holds it and its list scrolling within it — each with when it was last used, a way to rename
 * it and a way to end it. This one cannot be ended from here, and there is one gesture for ending
 * every other at once. A shared demo account sees where it is signed in but ends nothing, since
 * the devices it would end are other visitors'.
 *
 * An administrator looking at somebody else's account sees every device in one card, since none of
 * them is theirs, and may end one or all of them but rename none, told why where the server would
 * not. Where the devices could not be read it says so, with a way to try again.
 *
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 */
const DeviceList = ({ accountId }: DeviceListProps) => {
  const isAnother = accountId !== undefined;
  const source = useMemo(() => (accountId === undefined ? OWN : devicesOf(accountId)), [accountId]);
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [ending, setEnding] = useState<Device | null>(null);
  const [renaming, setRenaming] = useState<Device | null>(null);
  const [isEndingRest, setIsEndingRest] = useState(false);
  const { isDemo } = useWhatIMayDo();

  const { read: readDevices } = source;
  const read = useCallback(() => {
    setIsReading(true);
    void readDevices().then(
      (read) => {
        setDevices(read);
        setHasFailed(false);
        setIsReading(false);
      },
      () => {
        setHasFailed(true);
        setIsReading(false);
      },
    );
  }, [readDevices]);

  useEffect(read, [read]);

  const elsewhere = (devices ?? []).filter((device) => !device.isCurrent);

  const here = (devices ?? []).filter((device) => device.isCurrent);
  const ownNameOf = (device: Device): string =>
    device.identity === null
      ? namesOfSignedInDevice(device).device
      : sayAgain(nameTheDevice(device.identity));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {here.length === 0 ? null : (
        <Card title={say('common.thisDevice')} padding="none">
          <List inset>
            {here.map((device) => (
              <DeviceRow
                key={device.id}
                device={device}
                onRename={isDemo ? null : setRenaming}
                onEnd={null}
              />
            ))}
          </List>
        </Card>
      )}

      <Card
        className="min-h-0 flex-1"
        padding="none"
        title={
          isAnother ? say('common.signedIn') : say('screens.accountArea.deviceList.otherDevices')
        }
        actions={
          elsewhere.length === 0 || isDemo ? undefined : (
            <PanelCardAction
              icon={LogOutFilledIcon}
              onClick={() => {
                setIsEndingRest(true);
              }}
            >
              {isAnother
                ? say('screens.adminArea.accountsPanel.signOutEverywhere')
                : say('common.signOutEverywhereElse')}
            </PanelCardAction>
          )
        }
      >
        <AlertDialog
          title={say('common.signThisDeviceOut')}
          detail={
            ending === null
              ? ''
              : say('common.nameWillBeSignedOutAnd', {
                  name: namesOfSignedInDevice(ending).device,
                })
          }
          confirmLabel={say('common.signItOut')}
          destructive
          open={ending !== null}
          onOpenChange={(open) => {
            if (!open) {
              setEnding(null);
            }
          }}
          onConfirm={() => {
            const device = ending;

            setEnding(null);

            if (device !== null) {
              void source.end(device.id).then((why) => {
                if (!isAnother) {
                  read();

                  return;
                }

                if (why === null) {
                  worked(
                    say('screens.accountsPanel.accountDevices.nameIsSignedOut', {
                      name: namesOfSignedInDevice(device).device,
                    }),
                  );
                } else {
                  failed(why);
                }

                read();
              });
            }
          }}
        />

        <RenameDeviceDialog
          ownName={renaming === null ? '' : ownNameOf(renaming)}
          renamed={renaming?.renamed ?? null}
          isOpen={renaming !== null}
          onClose={() => {
            setRenaming(null);
          }}
          onRename={async (name) => {
            if (renaming === null) {
              return;
            }

            if (!(await renameDevice(renaming.id, name))) {
              failed(say('screens.accountArea.deviceList.thatDeviceCouldNotBeRenamed'));
            }

            read();
          }}
        />

        <AlertDialog
          title={
            isAnother
              ? say('screens.adminArea.accountsPanel.signThisAccountOutEverywhere')
              : say('common.signOutEverywhereElse2')
          }
          detail={
            isAnother
              ? say('screens.adminArea.accountsPanel.everySessionItHoldsWillBe')
              : sayCount(
                  'screens.accountArea.deviceList.countOtherDevicesWillBeSigned',
                  elsewhere.length,
                )
          }
          confirmLabel={say('common.signThemOut')}
          destructive
          busy={isWorking}
          open={isEndingRest}
          onOpenChange={(open) => {
            if (!open) {
              setIsEndingRest(false);
            }
          }}
          onConfirm={() => {
            setIsWorking(true);

            void source.endTheRest().then((why) => {
              setIsWorking(false);
              setIsEndingRest(false);

              if (isAnother) {
                if (why === null) {
                  worked(say('screens.adminArea.accountsPanel.signedThemOutEverywhere'));
                } else {
                  failed(why);
                }
              }

              read();
            });
          }}
        />

        {devices === null && hasFailed ? (
          <ErrorState
            title={
              isAnother
                ? say(
                    'screens.accountsPanel.accountDevices.whereThisAccountIsSignedInCouldNotBeRead',
                  )
                : say('screens.accountArea.deviceList.yourDevicesCouldNotBeRead')
            }
            tryingAgain={isReading}
            onTryAgain={read}
          />
        ) : devices === null ? (
          <Spinner
            center="area"
            label={
              isAnother
                ? say('screens.accountsPanel.accountDevices.readingThisAccountsDevices')
                : say('screens.accountArea.deviceList.readingYourDevices')
            }
            size="sm"
          />
        ) : elsewhere.length === 0 ? (
          <EmptyState
            icon={DevicesIcon}
            title={
              isAnother
                ? say('screens.accountsPanel.accountDevices.thisAccountIsNotSignedIn')
                : devices.length === 0
                  ? say('screens.accountArea.deviceList.nothingIsSignedInWhichCannot')
                  : say('screens.accountArea.deviceList.signedInNowhereElse')
            }
            size="compact"
          />
        ) : (
          <ScrollArea fade={24} className="min-h-0 flex-1">
            <List inset>
              {elsewhere.map((device) => (
                <DeviceRow
                  key={device.id}
                  device={device}
                  onRename={isDemo || isAnother ? null : setRenaming}
                  onEnd={isDemo ? null : setEnding}
                />
              ))}
            </List>
          </ScrollArea>
        )}
      </Card>
    </div>
  );
};

DeviceList.displayName = 'DeviceList';

export { DeviceList };
