import { sayAgain } from '@ValenceI18n/sayAgain';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { PanelCard } from '@ValenceUI/PanelCard';
import { LogOut as LogOutFilledIcon } from '@keyline-icons/react/fill';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { Button } from '@ValenceUI/Button';
import { DeviceRow } from './components/DeviceRow/DeviceRow';
import { Spinner } from '@ValenceUI/Spinner';
import {
  endDevice,
  endOtherDevices,
  fetchDevices,
  renameDevice,
} from '@ValenceClient/account/fetchDevices';
import { nameTheDevice } from '@ValenceCore/functions/nameTheDevice';
import { notify } from '@ValenceUI/notify';
import { namesOfSignedInDevice } from '@ValenceClient/account/namesOfSignedInDevice';
import { RenameDeviceDialog } from './components/RenameDeviceDialog/RenameDeviceDialog';
import type { Device } from '@ValenceClient/account/fetchDevices';
import { say } from '@ValenceI18n/say';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { sayCount } from '@ValenceI18n/sayCount';

const PAGE = 10;

/**
 * Everywhere this account is signed in — this device in a card of its own, every other in the
 * next, most recent first and a page at a time — each with when it was last used, a way to rename
 * it and a way to end it. This one cannot be ended from here, and there is one gesture for ending
 * every other at once. A shared demo account sees where it is signed in but ends nothing, since
 * the devices it would end are other visitors'.
 */
const DeviceList = () => {
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [ending, setEnding] = useState<Device | null>(null);
  const [renaming, setRenaming] = useState<Device | null>(null);
  const [isEndingRest, setIsEndingRest] = useState(false);
  const { isDemo } = useWhatIMayDo();

  const read = useCallback(() => {
    void fetchDevices().then(setDevices);
  }, []);

  useEffect(read, [read]);

  const elsewhere = (devices ?? []).filter((device) => !device.isCurrent);

  const [shown, setShown] = useState(PAGE);
  const here = (devices ?? []).filter((device) => device.isCurrent);
  const ownNameOf = (device: Device): string =>
    device.identity === null
      ? namesOfSignedInDevice(device).device
      : sayAgain(nameTheDevice(device.identity));

  return (
    <>
      {here.length === 0 ? null : (
        <PanelCard title={say('common.thisDevice')} isFlush>
          <ul>
            {here.map((device) => (
              <DeviceRow
                key={device.id}
                device={device}
                onRename={isDemo ? null : setRenaming}
                onEnd={null}
              />
            ))}
          </ul>
        </PanelCard>
      )}

      <PanelCard
        title={say('screens.accountArea.deviceList.otherDevices')}
        isFlush
        actions={
          elsewhere.length === 0 || isDemo ? undefined : (
            <PanelCardAction
              icon={LogOutFilledIcon}
              onClick={() => {
                setIsEndingRest(true);
              }}
            >
              {say('common.signOutEverywhereElse')}
            </PanelCardAction>
          )
        }
      >
        <ConfirmDialog
          title={say('common.signThisDeviceOut')}
          detail={
            ending === null
              ? ''
              : say('common.nameWillBeSignedOutAnd', {
                  name: namesOfSignedInDevice(ending).device,
                })
          }
          confirmLabel={say('common.signItOut')}
          isDestructive
          isOpen={ending !== null}
          onClose={() => {
            setEnding(null);
          }}
          onConfirm={() => {
            const device = ending;

            setEnding(null);

            if (device !== null) {
              void endDevice(device.id).then(read);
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
              notify.failed(say('screens.accountArea.deviceList.thatDeviceCouldNotBeRenamed'));
            }

            read();
          }}
        />

        <ConfirmDialog
          title={say('common.signOutEverywhereElse2')}
          detail={sayCount(
            'screens.accountArea.deviceList.countOtherDevicesWillBeSigned',
            elsewhere.length,
          )}
          confirmLabel={say('common.signThemOut')}
          isDestructive
          isBusy={isWorking}
          isOpen={isEndingRest}
          onClose={() => {
            setIsEndingRest(false);
          }}
          onConfirm={() => {
            setIsWorking(true);

            void endOtherDevices().then(() => {
              setIsWorking(false);
              setIsEndingRest(false);
              read();
            });
          }}
        />

        {devices === null ? (
          <Spinner
            isCentered
            label={say('screens.accountArea.deviceList.readingYourDevices')}
            size="sm"
          />
        ) : elsewhere.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-text-muted">
            {devices.length === 0
              ? say('screens.accountArea.deviceList.nothingIsSignedInWhichCannot')
              : say('screens.accountArea.deviceList.signedInNowhereElse')}
          </p>
        ) : (
          <>
            <ul
              aria-label={say('screens.accountArea.deviceList.whereYouAreSignedIn')}
              className="flex flex-col divide-y divide-[var(--surface-line)]"
            >
              {elsewhere.slice(0, shown).map((device) => (
                <DeviceRow
                  key={device.id}
                  device={device}
                  onRename={isDemo ? null : setRenaming}
                  onEnd={isDemo ? null : setEnding}
                />
              ))}
            </ul>

            {elsewhere.length <= shown ? null : (
              <div className="flex justify-center border-t border-[var(--surface-line)] p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShown((was) => was + PAGE);
                  }}
                >
                  {say('common.showMore')}
                </Button>
              </div>
            )}
          </>
        )}
      </PanelCard>
    </>
  );
};

DeviceList.displayName = 'DeviceList';

export { DeviceList };
