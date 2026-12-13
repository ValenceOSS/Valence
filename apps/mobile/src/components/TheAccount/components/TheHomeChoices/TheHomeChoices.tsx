import { Alert, StyleSheet, View } from 'react-native';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { leavingOff } from '@ValenceClient/home/leavingOff';
import { useOriginOf } from '@ValenceClient/linking/useOriginOf';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { AManyChoices } from '@ValenceMobile/components/AManyChoices/AManyChoices';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Toggle } from '@ValenceMobile/components/Toggle/Toggle';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';

const styles = StyleSheet.create({
  genres: { gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  words: { flex: 1, gap: 2 },
});

/**
 * What this profile keeps off its films and programmes home page: a switch for each library its
 * titles come from, saying which server each is on where some are on servers linked to this one,
 * and the genres whose titles stay off, any of which can be turned back on even once no library
 * holds it any more.
 */
const TheHomeChoices = () => {
  const colours = useTheColours();
  const { isOffered, preferences, isUnreadable, libraries, genres, change } = useHomePageChoices();
  const originOf = useOriginOf();
  const isAnyElsewhere = libraries.some((library) => library.linkedServerId !== null);

  /**
   * Keeps a change to what stays off the home page, and says so where it could not be kept.
   *
   * @param asked - The change, or how to work it out from what is kept off now.
   */
  const keep = (asked: Parameters<typeof change>[0]) => {
    void change(asked).then((isKept) => {
      if (!isKept) {
        Alert.alert(say('common.couldNotSaveYourHomePage'));
      }
    });
  };

  if (!isOffered) {
    return null;
  }

  if (isUnreadable) {
    return (
      <View style={styles.genres}>
        <Words tone="muted">{say('common.thatCouldNotBeRead')}</Words>
      </View>
    );
  }

  if (preferences === null) {
    return <ASpinner colour={colours.textMuted} />;
  }

  return (
    <>
      {libraries.length === 0 ? null : (
        <AGroup title={say('common.libraries')}>
          {libraries.map((library) => {
            const isOn = !preferences.leftOutLibraryIds.includes(library.id);

            return (
              <View key={library.id} style={styles.row}>
                <View style={styles.words}>
                  <Words>{library.name}</Words>
                  {isAnyElsewhere ? (
                    <Words size="small" tone="muted" lines={1}>
                      {originOf(library.id)?.name ?? say('common.thisServer')}
                    </Words>
                  ) : null}
                </View>

                <Toggle
                  label={say('common.showNameOnHome', { name: library.name })}
                  isOn={isOn}
                  onToggle={(isTurnedOn) => {
                    keep(leavingOff('library', library.id, !isTurnedOn));
                  }}
                />
              </View>
            );
          })}
        </AGroup>
      )}

      {genres.length === 0 ? null : (
        <AGroup title={say('common.genres')}>
          <View style={styles.genres}>
            <Words size="small" tone="muted">
              {say('common.titlesWithTheseGenresStayOffYourHomePage')}
            </Words>

            <AManyChoices
              label={say('common.genresToLeaveOff')}
              choices={genres.map((genre) => ({ id: genre, label: genre }))}
              chosen={preferences.leftOutGenres}
              onChange={(chosen) => {
                keep({ leftOutGenres: chosen });
              }}
            />
          </View>
        </AGroup>
      )}
    </>
  );
};

TheHomeChoices.displayName = 'TheHomeChoices';

export { TheHomeChoices };
