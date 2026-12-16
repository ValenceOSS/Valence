import { Platform, StyleSheet, View } from 'react-native';
import { HStack, Host, Picker, Text } from '@expo/ui/swift-ui';
import { frame, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Minus, Plus } from '@keyline-icons/react-native';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { durationWheels } from '@ValenceClient/screenTime/durationWheels';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Words } from '@ValenceMobile/components/Words/Words';
import type { ADurationWheelsProps } from './ADurationWheels.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const TALL = 180;

const styles = StyleSheet.create({
  stepper: { alignItems: 'center', flexDirection: 'row', gap: 16, justifyContent: 'center' },
  wheels: { height: TALL },
});

/**
 * A length of time chosen on two wheels, hours and minutes, as the phone's own timer chooses one,
 * the minutes in fives; where there are no such wheels, it steps five minutes either way. It never
 * comes to less than five minutes or more than the hours it allows, so the minutes wheel offers no
 * 0 min beside 0 h, and nothing past 0 min beside the most hours.
 *
 * @param minutes - The length now, in minutes.
 * @param mostHours - The longest it may be, in hours.
 * @param onChange - Told the length chosen, in minutes.
 */
const ADurationWheels = ({ minutes, mostHours, onChange }: ADurationWheelsProps) => {
  const { hours, over, step, hourChoices, minuteChoices, kept } = durationWheels(
    minutes,
    mostHours,
  );

  if (Platform.OS !== 'ios') {
    return (
      <View style={styles.stepper}>
        <Button
          tone="quiet"
          icon={Minus}
          label={say('phone.theScreenTime.fiveMinutesLess')}
          onPress={() => {
            onChange(kept(minutes - step));
          }}
        />
        <Words size="heading">{hoursInWords(minutes / 60)}</Words>
        <Button
          tone="quiet"
          icon={Plus}
          label={say('phone.theScreenTime.fiveMinutesMore')}
          onPress={() => {
            onChange(kept(minutes + step));
          }}
        />
      </View>
    );
  }

  return (
    <Host style={styles.wheels}>
      <HStack spacing={0}>
        <Picker
          label={say('screens.adminArea.addTriggerDialog.hours')}
          selection={`${hours}`}
          onSelectionChange={(picked) => {
            onChange(kept(Number.parseInt(picked, 10) * 60 + over));
          }}
          modifiers={[pickerStyle('wheel'), frame({ maxWidth: 400 })]}
        >
          {hourChoices.map((each) => (
            <Text key={each} modifiers={[tag(`${each}`)]}>
              {sayCount('common.count.hoursShort', each)}
            </Text>
          ))}
        </Picker>
        <Picker
          label={say('screens.adminArea.addTriggerDialog.minutes')}
          selection={`${over}`}
          onSelectionChange={(picked) => {
            onChange(kept(hours * 60 + Number.parseInt(picked, 10)));
          }}
          modifiers={[pickerStyle('wheel'), frame({ maxWidth: 400 })]}
        >
          {minuteChoices.map((each) => (
            <Text key={each} modifiers={[tag(`${each}`)]}>
              {sayCount('common.count.minutesShort', each)}
            </Text>
          ))}
        </Picker>
      </HStack>
    </Host>
  );
};

ADurationWheels.displayName = 'ADurationWheels';

export { ADurationWheels };
