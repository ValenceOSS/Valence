import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Lock } from '@keyline-icons/react-native';
import { isAPin } from '@ValenceContracts/functions/isAPin';
import { ABottomSheet } from '@ValenceMobile/components/ABottomSheet/ABottomSheet';
import { Button } from '@ValenceMobile/components/Button/Button';
import { TextField } from '@ValenceMobile/components/TextField/TextField';
import { Words } from '@ValenceMobile/components/Words/Words';
import type { APinSheetProps } from './APinSheet.types';
import { say } from '@ValenceI18n/say';

const styles = StyleSheet.create({
  whole: { gap: 12, paddingBottom: 12 },
});

/**
 * Keeps only the digits of what was typed, as many as a PIN may have.
 *
 * @param typed - What was typed.
 * @returns The digits.
 */
const digitsOf = (typed: string): string => typed.replace(/\D/gu, '').slice(0, 8);

/**
 * A sheet that asks for a new PIN twice, as choosing one on the faces does, and keeps it once both
 * match, saying why it was refused where it was.
 *
 * @param isOpen - Whether it is showing.
 * @param title - What the PIN is for.
 * @param why - Why a PIN is being asked for, where it is not plain.
 * @param onClose - Told to put it away.
 * @param onSet - Keeps the PIN, saying why it was refused, or null where it was kept.
 */
const APinSheet = ({ isOpen, title, why, onClose, onSet }: APinSheetProps) => {
  const [pin, setPin] = useState('');
  const [again, setAgain] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [isSetting, setIsSetting] = useState(false);
  const canSet = isAPin(pin) && pin === again && !isSetting;

  const close = () => {
    setPin('');
    setAgain('');
    setProblem(null);
    onClose();
  };

  const set = () => {
    if (!canSet) {
      return;
    }

    setIsSetting(true);
    setProblem(null);
    void onSet(pin).then((refused) => {
      setIsSetting(false);

      if (refused !== null) {
        setProblem(refused);

        return;
      }

      close();
    });
  };

  return (
    <ABottomSheet isOpen={isOpen} label={title} title={title} onClose={close}>
      <View style={styles.whole}>
        {why === undefined ? null : <Words tone="muted">{why}</Words>}

        <TextField
          label={say('screens.whoIsWatching.newPin')}
          value={pin}
          onValueChange={(typed) => {
            setPin(digitsOf(typed));
          }}
          placeholder={say('screens.whoIsWatching.fourToEightDigits')}
          keyboard="code"
          isSecret
          onSubmit={set}
        />

        <TextField
          label={say('screens.whoIsWatching.typeThePinAgain')}
          value={again}
          onValueChange={(typed) => {
            setAgain(digitsOf(typed));
          }}
          placeholder={say('screens.whoIsWatching.typeThePinAgain')}
          keyboard="code"
          isSecret
          onSubmit={set}
        />

        {again !== '' && again !== pin ? (
          <Words tone="danger">{say('screens.whoIsWatching.thosePinsDoNotMatch')}</Words>
        ) : null}

        {problem === null ? null : <Words tone="danger">{problem}</Words>}

        <Button tone="bold" icon={Lock} isBusy={isSetting} isDisabled={!canSet} onPress={set}>
          {say('common.save')}
        </Button>
      </View>
    </ABottomSheet>
  );
};

APinSheet.displayName = 'APinSheet';

export { APinSheet };
