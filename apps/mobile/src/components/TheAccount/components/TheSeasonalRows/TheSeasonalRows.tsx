import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { Toggle } from '@ValenceMobile/components/Toggle/Toggle';
import { Words } from '@ValenceMobile/components/Words/Words';
import { say } from '@ValenceI18n/say';

const styles = StyleSheet.create({
  asks: { flex: 1, gap: 4 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 16 },
});

/**
 * Whether the home page of the profile watching shows the rows of films for the time of year, kept
 * the moment it is switched, on a server that has them; one that is not kept says so as the switch
 * goes back.
 */
const TheSeasonalRows = () => {
  const change = useProfileChange();
  const hasSeasons = useServerHas('library.seasonalFilms') === true;
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const [refusal, setRefusal] = useState<string | null>(null);

  if (!hasSeasons || profile === null) {
    return null;
  }

  return (
    <>
      <AGroup>
        <View style={styles.row}>
          <View style={styles.asks}>
            <Words>{say('screens.accountArea.profileSettings.seasonalRows')}</Words>
            <Words size="small" tone="muted">
              {say('screens.accountArea.profileSettings.showsChristmasFilmsOnTheHomePage')}
            </Words>
          </View>
          <Toggle
            label={say('screens.accountArea.profileSettings.seasonalRows')}
            isOn={profile.showsSeasonalRows}
            onToggle={(isOn) => {
              setRefusal(null);
              void change({ showsSeasonalRows: isOn }).then((isKept) => {
                if (!isKept) {
                  setRefusal(say('common.thoseChangesWereNotSaved'));
                }
              });
            }}
          />
        </View>
      </AGroup>

      {refusal === null ? null : <Words tone="danger">{refusal}</Words>}
    </>
  );
};

TheSeasonalRows.displayName = 'TheSeasonalRows';

export { TheSeasonalRows };
