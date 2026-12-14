import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Home, Palette, Tv } from '@keyline-icons/react-native';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { languageChoices } from '@ValenceClient/language/languageChoices';
import { usePluginThemeChoice } from '@ValenceClient/plugins/usePluginThemeChoice';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import { Button } from '@ValenceTv/components/Button/Button';
import { FocusGuide } from '@ValenceTv/components/FocusGuide/FocusGuide';
import { joinFacts } from '@ValenceTv/library/joinFacts';
import { useDarkThemes } from '@ValenceTv/plugins/useDarkThemes';
import { tokens } from '@ValenceTv/theme/tokens';
import type { PreferencesProps } from './Preferences.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

/**
 * The preferences of the profile watching, as a row of buttons each saying in short how it is set
 * and opening its page in the panel down the right.
 *
 * @param language - The language chosen here, or the choice to follow the television.
 * @param isTurningNextTime - Whether the layout turns the next time Valence opens.
 * @param onOpen - Told which page to open.
 * @param onFocus - Told when the remote lands on any of the buttons.
 * @param openers - Handed each button, for the remote to go back to as its page closes.
 */
const Preferences = ({
  language,
  isTurningNextTime,
  onOpen,
  onFocus,
  openers,
}: PreferencesProps) => {
  const themes = useDarkThemes();
  const { choice } = usePluginThemeChoice();
  const [openedIn] = useState(choice);
  const watching = useQuery(profileQueries.watching());
  const canSkipIntros = useServerHas('playback.skipsIntros') === true;
  const hasSeasonalRows = useServerHas('library.seasonalFilms') === true;
  const home = useHomePageChoices();
  const profile = watching.data ?? null;
  const { appearance, whileWatching, homePage } = openers;

  const themeName =
    themes.find((theme) => `${theme.pluginId}/${theme.id}` === choice)?.name ?? null;
  const languageName = languageChoices().find((one) => one.id === language)?.label ?? language;

  const leftOut = home.preferences?.leftOutLibraryIds ?? [];
  const shown = home.libraries.filter((library) => !leftOut.includes(library.id)).length;
  const hasLibraries = home.preferences !== null && home.libraries.length > 0;
  const hasHomePage =
    home.isUnreadable ||
    hasLibraries ||
    (home.preferences !== null && home.genres.length > 0) ||
    (hasSeasonalRows && profile !== null);

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{say('common.preferences')}</Text>

      <FocusGuide isRemembering style={styles.row}>
        <Button
          ref={appearance}
          label={say('common.appearance')}
          detail={joinFacts([themeName, languageName])}
          icon={Palette}
          variant="secondary"
          onFocus={onFocus}
          onPress={() => {
            onOpen('appearance');
          }}
        />

        {profile === null ? null : (
          <Button
            ref={whileWatching}
            label={say('common.playback')}
            detail={joinFacts([
              canSkipIntros && profile.skipsIntros ? say('tv.account.skipsIntros') : null,
              profile.askStillWatchingAfter === STILL_WATCHING_OFF
                ? say('tv.account.neverAsksIfStillWatching')
                : sayCount('tv.account.asksAfterEpisodes', profile.askStillWatchingAfter),
            ])}
            icon={Tv}
            variant="secondary"
            onFocus={onFocus}
            onPress={() => {
              onOpen('whileWatching');
            }}
          />
        )}

        {hasHomePage ? (
          <Button
            ref={homePage}
            label={say('common.homePage')}
            {...(home.isUnreadable
              ? { detail: say('common.thatCouldNotBeRead') }
              : hasLibraries
                ? {
                    detail:
                      shown === home.libraries.length
                        ? say('common.everyLibrary2')
                        : sayCount('tv.account.librariesShownOfTotal', home.libraries.length, {
                            done: shown,
                          }),
                  }
                : {})}
            icon={Home}
            variant="secondary"
            onFocus={onFocus}
            onPress={() => {
              onOpen('homePage');
            }}
          />
        ) : null}
      </FocusGuide>

      {choice === openedIn ? null : (
        <Text style={styles.note}>{say('tv.account.themeChoice.valenceOpensInThisThemeThe')}</Text>
      )}

      {isTurningNextTime ? (
        <Text style={styles.note}>{say('common.layoutTurnsNextTime')}</Text>
      ) : null}
    </View>
  );
};

Preferences.displayName = 'Preferences';

const styles = StyleSheet.create({
  section: { alignSelf: 'stretch', gap: tokens.space.sm, marginTop: tokens.space.lg },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    fontWeight: '600',
    paddingLeft: tokens.space.md,
  },
  row: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.space.md,
    padding: tokens.space.md,
  },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    paddingLeft: tokens.space.md,
  },
});

export { Preferences };
