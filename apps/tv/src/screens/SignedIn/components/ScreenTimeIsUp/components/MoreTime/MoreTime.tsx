import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Minus, Plus } from '@keyline-icons/react-native';
import { durationWheels } from '@ValenceClient/screenTime/durationWheels';
import { useGivingMoreTime } from '@ValenceClient/screenTime/useGivingMoreTime';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { Button } from '@ValenceTv/components/Button/Button';
import { TextField } from '@ValenceTv/components/TextField/TextField';
import { useMenuToClose } from '@ValenceTv/navigation/useMenuToClose';
import { tokens } from '@ValenceTv/theme/tokens';
import type { MoreTimeProps } from './MoreTime.types';
import { say } from '@ValenceI18n/say';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

const MOST_HOURS = 12;

/**
 * How the account's owner adds screen time for the profile watching there and then, as the web and
 * the phone add it: how much, from a row of 15 min, 30 min and 1 h, or any length in fives on a
 * custom choice stepped up and down with the remote, its less under the first choice and its more
 * under the last so the remote goes down to whichever is nearer, and their PIN, typed with the remote's number
 * pad, where the remote starts. Menu puts it away again, as cancelling does.
 *
 * @param onCancel - Told the owner is not adding time after all.
 */
const MoreTime = ({ onCancel }: MoreTimeProps) => {
  const giving = useGivingMoreTime();
  const [isCustom, setIsCustom] = useState(false);
  const { step, kept } = durationWheels(giving.minutes, MOST_HOURS);

  useMenuToClose(onCancel);

  const give = () => {
    void giving.give();
  };

  return (
    <View style={styles.form}>
      <Text style={styles.note}>{say('screens.screenTime.theOwnerCanGiveMoreTime')}</Text>

      <View style={styles.choices}>
        {giving.choices.map((each) => (
          <View key={each} style={styles.choice}>
            <Button
              label={hoursInWords(each / 60)}
              variant={!isCustom && each === giving.minutes ? 'primary' : 'soft'}
              isWide
              onPress={() => {
                setIsCustom(false);
                giving.choose(each);
              }}
            />
          </View>
        ))}
        <View style={styles.choice}>
          <Button
            label={say('screens.adminArea.addLibraryDialog.custom')}
            variant={isCustom ? 'primary' : 'soft'}
            isWide
            onPress={() => {
              setIsCustom(true);
            }}
          />
        </View>
      </View>

      {isCustom ? (
        <View style={styles.stepper}>
          <View style={styles.step}>
            <Button
              label={say('phone.theScreenTime.fiveMinutesLess')}
              icon={Minus}
              isIconOnly
              variant="soft"
              onPress={() => {
                giving.choose(kept(giving.minutes - step));
              }}
            />
          </View>
          <Text style={styles.length}>{hoursInWords(giving.minutes / 60)}</Text>
          <View style={styles.step}>
            <Button
              label={say('phone.theScreenTime.fiveMinutesMore')}
              icon={Plus}
              isIconOnly
              variant="soft"
              onPress={() => {
                giving.choose(kept(giving.minutes + step));
              }}
            />
          </View>
        </View>
      ) : null}

      <TextField
        key={`pin-${giving.refusals.toString()}`}
        label={say('screens.screenTime.ownersPin')}
        value={giving.pin}
        onChange={giving.typePin}
        onSubmit={give}
        keyboardType="number-pad"
        isSecret
        hasPreferredFocus
      />

      {giving.problem === null ? null : <Text style={styles.problem}>{giving.problem}</Text>}

      <View style={styles.ways}>
        <Button
          label={say('phone.theScreenTime.addSomeTime', {
            time: hoursInWords(giving.minutes / 60),
          })}
          variant="confirm"
          isWide
          isLoading={giving.isSending}
          isDisabled={!giving.mayGive}
          onPress={give}
        />

        <Button label={say('common.cancel')} variant="soft" isWide onPress={onCancel} />
      </View>
    </View>
  );
};

MoreTime.displayName = 'MoreTime';

const styles = StyleSheet.create({
  form: { alignSelf: 'stretch', gap: tokens.space.md },
  choices: { flexDirection: 'row', gap: tokens.space.sm },
  choice: { flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: tokens.space.sm },
  step: { flex: 1, alignItems: 'center' },
  length: {
    flex: 2,
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    fontWeight: '600',
    textAlign: 'center',
  },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    lineHeight: 32,
    textAlign: 'center',
  },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.danger,
    fontSize: tokens.type.small,
    textAlign: 'center',
  },
  ways: { gap: tokens.space.md },
});

export { MoreTime };
