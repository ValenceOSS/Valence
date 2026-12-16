import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PROFILE_COLOURS } from '@ValenceContracts/schemas/ViewerProfile';
import { AColourSwatches } from '@ValenceMobile/components/AColourSwatches/AColourSwatches';
import { ACustomSwatch } from '@ValenceMobile/components/AColourSwatches/components/ACustomSwatch/ACustomSwatch';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import type { AColourGroupProps } from './AColourGroup.types';
import { say } from '@ValenceI18n/say';

const SETTLES_AFTER_MS = 400;

const styles = StyleSheet.create({
  swatches: { padding: 16 },
});

/**
 * A profile's colour, chosen on its page: the ready colours laid out across the card, and under them
 * a row that opens a picker for any colour at all. A ready colour is passed on at once; one from the
 * picker once it has stayed put for a moment, so dragging through it does not send every colour on
 * the way.
 *
 * @param value - The colour now.
 * @param onChoose - Told the colour chosen.
 */
const AColourGroup = ({ value, onChoose }: AColourGroupProps) => {
  const [held, setHeld] = useState<string | null>(null);
  const waiting = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = (held ?? value).toLowerCase();
  const isReady = PROFILE_COLOURS.some((colour) => colour.toLowerCase() === shown);

  useEffect(
    () => () => {
      if (waiting.current !== null) {
        clearTimeout(waiting.current);
      }
    },
    [],
  );

  const choose = (colour: string) => {
    if (waiting.current !== null) {
      clearTimeout(waiting.current);
      waiting.current = null;
    }

    setHeld(null);
    onChoose(colour);
  };

  const pick = (colour: string) => {
    setHeld(colour);

    if (waiting.current !== null) {
      clearTimeout(waiting.current);
    }

    waiting.current = setTimeout(() => {
      waiting.current = null;
      setHeld(null);
      onChoose(colour);
    }, SETTLES_AFTER_MS);
  };

  return (
    <AGroup title={say('common.colour')}>
      <View style={styles.swatches}>
        <AColourSwatches
          value={held ?? value}
          options={PROFILE_COLOURS}
          isWrapped
          hasCustom={false}
          onChoose={choose}
        />
      </View>
      <ACustomSwatch
        label={say('screens.colourChoice.customColour')}
        says={say('screens.colourChoice.customColour')}
        value={isReady ? '' : (held ?? value)}
        onChoose={pick}
      />
    </AGroup>
  );
};

AColourGroup.displayName = 'AColourGroup';

export { AColourGroup };
