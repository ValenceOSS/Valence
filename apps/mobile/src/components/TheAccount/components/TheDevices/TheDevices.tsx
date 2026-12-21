import { LogOut, Tv } from '@keyline-icons/react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, StyleSheet, View } from 'react-native';
import { endOtherDevices, fetchDevices } from '@ValenceClient/account/fetchDevices';
import { namesOfSignedInDevice } from '@ValenceClient/account/namesOfSignedInDevice';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { AnAccountRow } from '@ValenceMobile/components/AnAccountRow/AnAccountRow';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { DEVICES } from '@ValenceMobile/components/TheAccount/DEVICES';
import { deviceGlyphOf } from '@ValenceMobile/components/TheAccount/deviceGlyphOf';
import { ThisPhonesNotifications } from '@ValenceMobile/components/TheAccount/components/TheDevices/components/ThisPhonesNotifications/ThisPhonesNotifications';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';
import type { TheDevicesProps } from './TheDevices.types';

const styles = StyleSheet.create({
  section: { padding: 16 },
});

/**
 * The devices signed in to this account, as the Security page lays out its parts: a way to sign a
 * television in, this phone's notifications, every device — this phone first — opening a page of
 * its own, and a way to sign out everywhere else.
 *
 * @param onOpen - Told to open a page further in: the television's, or one device's by its id.
 */
const TheDevices = ({ onOpen }: TheDevicesProps) => {
  const cache = useQueryClient();
  const colours = useTheColours();
  const { isDemo } = useWhatIMayDo();
  const devices = useQuery({ queryKey: DEVICES, queryFn: fetchDevices });
  const inOrder = [...(devices.data ?? [])].sort(
    (one, other) => Number(other.isCurrent) - Number(one.isCurrent),
  );
  const hasOthers = inOrder.some((device) => !device.isCurrent);

  const endTheRest = () => {
    Alert.alert(
      say('common.signOutEverywhereElse2'),
      say('common.everyOtherDeviceWillHaveToSignIn'),
      [
        { text: say('common.keepThem'), style: 'cancel' },
        {
          text: say('common.signThemOut'),
          style: 'destructive',
          onPress: () => {
            void endOtherDevices().then(() => cache.invalidateQueries({ queryKey: DEVICES }));
          },
        },
      ],
    );
  };

  return (
    <>
      <AGroup>
        <AnAccountRow
          icon={Tv}
          says={say('common.signInATelevision')}
          onPress={() => {
            onOpen('television');
          }}
        />
      </AGroup>

      <ThisPhonesNotifications />

      <AGroup title={say('screens.accountArea.deviceList.whereYouAreSignedIn')}>
        {devices.isPending ? (
          <View style={styles.section}>
            <ASpinner colour={colours.textMuted} />
          </View>
        ) : devices.isError ? (
          <View style={styles.section}>
            <Words tone="danger">{say('common.thoseCouldNotBeRead')}</Words>
          </View>
        ) : (
          inOrder.map((device) => {
            const { device: named, client } = namesOfSignedInDevice(device);
            const lastActive = saidWhen(device.lastActiveAt ?? device.signedInAt);
            const when = device.isActiveNow
              ? say('screens.adminArea.overviewPanel.activeNow')
              : lastActive === null
                ? null
                : say('common.lastActiveWhen', { lastActiveAt: lastActive });

            return (
              <AnAccountRow
                key={device.id}
                icon={deviceGlyphOf(device.identity)}
                says={named}
                detail={[client, when].filter((part) => part !== null).join(' · ')}
                {...(device.isCurrent ? { value: say('phone.aDevicesSheet.thisPhone') } : {})}
                onPress={() => {
                  onOpen(device.id);
                }}
              />
            );
          })
        )}
      </AGroup>

      {hasOthers && !isDemo ? (
        <AGroup>
          <AnAccountRow
            icon={LogOut}
            says={say('common.signOutEverywhereElse')}
            isDestructive
            onPress={endTheRest}
          />
        </AGroup>
      ) : null}
    </>
  );
};

TheDevices.displayName = 'TheDevices';

export { TheDevices };
