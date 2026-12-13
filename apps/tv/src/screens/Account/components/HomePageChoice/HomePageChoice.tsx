import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@ValenceTv/components/Button/Button';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { tokens } from '@ValenceTv/theme/tokens';
import type { HomePageChoiceProps } from './HomePageChoice.types';
import { say } from '@ValenceI18n/say';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

const styles = StyleSheet.create({
  choice: { gap: tokens.space.sm },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    fontWeight: '600',
  },
  lists: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space.sm },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
  },
});

/**
 * What the profile watching keeps off its home page, as a button for its libraries and one for its
 * genres, each saying how many and opening its list, where the server keeps it, or that it could
 * not be read.
 *
 * @param onLibraries - Called to open the list of libraries.
 * @param onGenres - Called to open the list of genres.
 * @param onFocus - Told when the remote lands on either button.
 */
const HomePageChoice = ({ onLibraries, onGenres, onFocus }: HomePageChoiceProps) => {
  const { preferences, isUnreadable, libraries, genres } = useHomePageChoices();

  if (isUnreadable) {
    return (
      <View style={styles.choice}>
        <Text style={styles.heading}>{say('common.homePage')}</Text>
        <Text style={styles.note}>{say('common.thatCouldNotBeRead')}</Text>
      </View>
    );
  }

  if (preferences === null || (libraries.length === 0 && genres.length === 0)) {
    return null;
  }

  const shown = libraries.filter(
    (library) => !preferences.leftOutLibraryIds.includes(library.id),
  ).length;

  return (
    <View style={styles.choice}>
      <Text style={styles.heading}>{say('common.homePage')}</Text>

      <View style={styles.lists}>
        {libraries.length === 0 ? null : (
          <Button
            label={say('common.libraries')}
            detail={
              shown === libraries.length
                ? say('common.all')
                : say('common.doneOfTotal', {
                    done: shown.toString(),
                    total: libraries.length.toString(),
                  })
            }
            variant="secondary"
            {...(onFocus === undefined ? {} : { onFocus })}
            onPress={onLibraries}
          />
        )}

        {genres.length === 0 ? null : (
          <Button
            label={say('common.genresToLeaveOff')}
            detail={
              preferences.leftOutGenres.length === 0
                ? say('common.none')
                : preferences.leftOutGenres.length.toString()
            }
            variant="secondary"
            {...(onFocus === undefined ? {} : { onFocus })}
            onPress={onGenres}
          />
        )}
      </View>

      <Text style={styles.note}>{say('common.chooseWhatShowsOnYourHomePage')}</Text>
    </View>
  );
};

HomePageChoice.displayName = 'HomePageChoice';

export { HomePageChoice };
