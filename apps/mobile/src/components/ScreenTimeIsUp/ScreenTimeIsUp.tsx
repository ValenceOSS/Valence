import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Plus } from '@keyline-icons/react-native';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import { useGivingMoreTime } from '@ValenceClient/screenTime/useGivingMoreTime';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { ABottomSheet } from '@ValenceMobile/components/ABottomSheet/ABottomSheet';
import { ADurationWheels } from '@ValenceMobile/components/ADurationWheels/ADurationWheels';
import { AFace } from '@ValenceMobile/components/AFace/AFace';
import { AFaceMarks } from '@ValenceMobile/components/AFaceMarks/AFaceMarks';
import { AGlassRing } from '@ValenceMobile/components/AGlassRing/AGlassRing';
import { AWayInLights } from '@ValenceMobile/components/AWayInLights/AWayInLights';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { TextField } from '@ValenceMobile/components/TextField/TextField';
import { Words } from '@ValenceMobile/components/Words/Words';
import type { ScreenTimeIsUpProps } from './ScreenTimeIsUp.types';
import { say } from '@ValenceI18n/say';

const FACE = 112;

const MOST_HOURS = 12;

const styles = StyleSheet.create({
  asking: { gap: 14, paddingBottom: 12 },
  page: { flex: 1 },
  said: { alignItems: 'center', gap: 10 },
  ways: { alignSelf: 'stretch', gap: 12 },
  whole: { alignItems: 'center', gap: 28 },
});

/**
 * What covers the whole phone once the profile watching has used its screen time for the day, or
 * it is bedtime, lit in the profile's colours as choosing who is watching is, with their face in
 * its ring of glass as their own page shows it: the way to switch to somebody else, and — where
 * the account's owner has a PIN — a way for them to add time there and then, in a sheet with how
 * much on wheels of hours and minutes, as the profile's own screen time page adds it, and their PIN.
 *
 * @param standing - Where the profile stands with its screen time.
 * @param watcher - Who is watching, for their face.
 * @param onSwitchProfile - Told to let go of the profile, so the phone asks who is watching.
 */
const ScreenTimeIsUp = ({ standing, watcher, onSwitchProfile }: ScreenTimeIsUpProps) => {
  const [isAsking, setIsAsking] = useState(false);
  const giving = useGivingMoreTime();
  const isBedtime = standing.state === 'bedtime';
  const title =
    watcher === null
      ? say('phone.theScreenTime.addTime')
      : say('phone.theScreenTime.addTimeForName', { name: watcher.name });

  const stopAsking = () => {
    setIsAsking(false);
    giving.startAgain();
  };

  return (
    <View style={styles.page}>
      <AWayInLights profile={watcher} />

      <Screen scrolls centres isSeeThrough holdsStillWhileItFits>
        <View style={styles.whole}>
          {watcher === null ? null : (
            <View>
              <AGlassRing side={FACE}>
                <AFace profile={watcher} side={FACE} isUnmarked />
              </AGlassRing>
              {watcher.isKids === true ? (
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <AFaceMarks profile={watcher} side={FACE} />
                </View>
              ) : null}
            </View>
          )}

          <View style={styles.said}>
            <Words size="display" isCentred>
              {isBedtime
                ? say('screens.screenTime.itIsBedtime')
                : say('screens.screenTime.thatIsItForToday')}
            </Words>

            <Words tone="muted" isCentred>
              {isBedtime && standing.bedtime !== null
                ? say('screens.screenTime.bedtimeEndsAtTime', {
                    time: clockTimeOf(standing.bedtime.until),
                  })
                : say('screens.screenTime.screenTimeStartsAgainTomorrow')}
            </Words>
          </View>

          <View style={styles.ways}>
            <Button tone="bold" onPress={onSwitchProfile}>
              {say('screens.appShell.switchProfile')}
            </Button>

            {standing.mayAskForMore ? (
              <Button
                tone="ghost"
                icon={Plus}
                isIconAfter
                isWide
                onPress={() => {
                  setIsAsking(true);
                }}
              >
                {say('phone.theScreenTime.addTime')}
              </Button>
            ) : null}
          </View>
        </View>
      </Screen>

      <ABottomSheet isOpen={isAsking} label={title} title={title} onClose={stopAsking}>
        <View style={styles.asking}>
          <Words tone="muted" isCentred>
            {say('screens.screenTime.theOwnerCanGiveMoreTime')}
          </Words>

          <ADurationWheels
            minutes={giving.minutes}
            mostHours={MOST_HOURS}
            onChange={giving.choose}
          />

          <TextField
            label={say('screens.screenTime.ownersPin')}
            value={giving.pin}
            onValueChange={giving.typePin}
            placeholder={say('screens.screenTime.ownersPin')}
            keyboard="code"
            isSecret
            onSubmit={() => {
              void giving.give();
            }}
          />

          {giving.problem === null ? null : (
            <Words tone="danger" isCentred>
              {giving.problem}
            </Words>
          )}

          <Button
            tone="bold"
            isWide
            isBusy={giving.isSending}
            isDisabled={!giving.mayGive}
            onPress={() => {
              void giving.give();
            }}
          >
            {say('phone.theScreenTime.addSomeTime', { time: hoursInWords(giving.minutes / 60) })}
          </Button>
        </View>
      </ABottomSheet>
    </View>
  );
};

ScreenTimeIsUp.displayName = 'ScreenTimeIsUp';

export { ScreenTimeIsUp };
