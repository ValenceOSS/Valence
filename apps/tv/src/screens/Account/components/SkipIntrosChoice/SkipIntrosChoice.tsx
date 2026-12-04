import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from '@keyline-icons/react-native/fill';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { saveProfile } from '@ValenceClient/profiles/fetchProfiles';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { Button } from '@ValenceTv/components/Button/Button';
import { tokens } from '@ValenceTv/theme/tokens';
import type { SkipIntrosChoiceProps } from './SkipIntrosChoice.types';
import { say } from '@ValenceI18n/say';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

const styles = StyleSheet.create({
  choice: { alignItems: 'flex-start', gap: tokens.space.sm },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
  },
});

/**
 * Turns skipping intros by itself on or off for the profile watching, saved to the server at once,
 * where the server can keep the choice.
 *
 * @param onFocus - Told when the remote lands on it.
 */
const SkipIntrosChoice = ({ onFocus }: SkipIntrosChoiceProps) => {
  const cache = useQueryClient();
  const canSkipIntros = useServerHas('playback.skipsIntros') === true;
  const watching = useQuery(profileQueries.watching());
  const [isSaving, setIsSaving] = useState(false);
  const profile = watching.data ?? null;

  if (!canSkipIntros || profile === null) {
    return null;
  }

  const turn = async () => {
    const isOn = !profile.skipsIntros;

    setIsSaving(true);

    const saved = await saveProfile(
      profile.id,
      profile.name,
      profile.colour,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      isOn,
    );

    if (saved) {
      cache.setQueryData(profileQueries.watching().queryKey, (held) =>
        held === undefined || held === null ? held : { ...held, skipsIntros: isOn },
      );
      await cache.invalidateQueries({ queryKey: profileQueries.key });
    }

    setIsSaving(false);
  };

  return (
    <View style={styles.choice}>
      <Button
        label={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
        detail={profile.skipsIntros ? say('common.on') : say('common.off')}
        variant="secondary"
        isLoading={isSaving}
        {...(profile.skipsIntros ? { icon: Check } : {})}
        {...(onFocus === undefined ? {} : { onFocus })}
        onPress={() => {
          void turn();
        }}
      />

      <Text style={styles.note}>
        {say('screens.accountArea.profileSettings.jumpsPastAnEpisodesIntro')}
      </Text>
    </View>
  );
};

SkipIntrosChoice.displayName = 'SkipIntrosChoice';

export { SkipIntrosChoice };
