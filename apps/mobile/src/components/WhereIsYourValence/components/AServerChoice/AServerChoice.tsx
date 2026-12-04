import { ChevronRight } from '@keyline-icons/react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { ALayersMark } from '@ValenceMobile/components/ALayersMark/ALayersMark';
import { ARemotePicture } from '@ValenceMobile/components/ARemotePicture/ARemotePicture';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { withAlpha } from '@ValenceCore/functions/withAlpha';
import { nameWithoutItsPort } from '@ValenceClient/session/nameWithoutItsPort';
import type { AServerChoiceProps } from './AServerChoice.types';
import { say } from '@ValenceI18n/say';

const MARK_HIGH = 24;

const WIDER_BY = 140 / 132;

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  said: { flex: 1, gap: 2 },
  logo: { width: MARK_HIGH, height: MARK_HIGH, borderRadius: 6 },
});

/**
 * One Valence to choose, as the desktop lists the ones it found on the network and the ones it has
 * used before: its logo, what it is called and the address it answers on, pressed to use it. Where
 * it is called by its address, the address is not said twice, nor is the port it announced. One with no logo, or whose logo
 * cannot be read, shows Valence's layers.
 *
 * @param name - What it is called.
 * @param address - Where it answers.
 * @param logo - Where its logo is, or nothing where it has none or has not said.
 * @param onChoose - Told its address.
 */
const AServerChoice = ({ name: called, address, logo, onChoose }: AServerChoiceProps) => {
  const colours = useTheColours();
  const name = nameWithoutItsPort(called, address);
  const shown = address.replace(/^https?:\/\//u, '');
  const [missing, setMissing] = useState<string | null>(null);

  return (
    <Button
      tone="bare"
      label={say('phone.whereIsYourValence.aServerChoice.useName', { name })}
      onPress={() => {
        onChoose(address);
      }}
    >
      <View style={[styles.row, { backgroundColor: withAlpha(colours.text, 0.08) }]}>
        {logo === null || logo === missing ? (
          <ALayersMark
            width={MARK_HIGH * WIDER_BY}
            height={MARK_HIGH}
            ink={colours.text}
            label={say('common.valence')}
          />
        ) : (
          <ARemotePicture
            uri={logo}
            fit="contain"
            style={styles.logo}
            label={say('common.logoOfName', { name })}
            onMissing={() => {
              setMissing(logo);
            }}
          />
        )}

        <View style={styles.said}>
          <Words lines={1}>{name}</Words>
          {name === shown ? null : (
            <Words size="small" tone="muted" lines={1}>
              {shown}
            </Words>
          )}
        </View>

        <Icon of={ChevronRight} colour={colours.textMuted} />
      </View>
    </Button>
  );
};

AServerChoice.displayName = 'AServerChoice';

export { AServerChoice };
