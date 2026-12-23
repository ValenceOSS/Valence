import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import { STILL_WATCHING_CHOICES } from '@ValenceClient/profiles/STILL_WATCHING_CHOICES';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { SegmentedRow } from '@ValenceMobile/components/SegmentedRow/SegmentedRow';
import { AControlRow } from '@ValenceMobile/components/AControlRow/AControlRow';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';

const styles = StyleSheet.create({
  asks: { gap: 4 },
  row: { gap: 12, padding: 16 },
});

/**
 * How playback behaves for the profile watching: after how many episodes it asks whether anybody is
 * still watching, whether it plays the best copy a linked server has where there is one, and, where
 * the server can find them, whether it skips intros. Each choice is kept the moment it is made, and
 * one that is not kept says so as the switch goes back.
 */
const TheWhileWatching = () => {
  const colours = useTheColours();
  const change = useProfileChange();
  const canShowOnScreen = useServerHas('playback.onScreen') === true;
  const canSkipIntros = useServerHas('playback.skipsIntros') === true;
  const hasLinkedServers = useHasLinkedServers();
  const asked = useQuery(profileQueries.watching());
  const profile = asked.data ?? null;
  const [refusal, setRefusal] = useState<string | null>(null);

  if (profile === null) {
    return asked.isPending ? (
      <ASpinner colour={colours.textMuted} />
    ) : (
      <Words tone="danger">{say('phone.theAccount.theProfile.thatProfileCouldNotBeRead')}</Words>
    );
  }

  /**
   * Keeps one choice, and says so where it could not be kept.
   *
   * @param chosen - The choice.
   */
  const keep = (chosen: ProfileChange) => {
    setRefusal(null);
    void change(chosen).then((isKept) => {
      if (!isKept) {
        setRefusal(say('common.thoseChangesWereNotSaved'));
      }
    });
  };

  return (
    <>
      <AGroup>
        <View style={styles.row}>
          <View style={styles.asks}>
            <Words>{say('common.askIfYouAreStillWatching')}</Words>
            <Words size="small" tone="muted">
              {say('screens.accountArea.short.stillWatching')}
            </Words>
          </View>

          <SegmentedRow
            label={say('common.askIfYouAreStillWatching')}
            items={STILL_WATCHING_CHOICES}
            value={
              profile.askStillWatchingAfter === STILL_WATCHING_OFF
                ? 'off'
                : profile.askStillWatchingAfter.toString()
            }
            onSelect={(chosen) => {
              keep({
                askStillWatchingAfter: chosen === 'off' ? STILL_WATCHING_OFF : Number(chosen),
              });
            }}
            fills
          />
        </View>

        {hasLinkedServers ? (
          <AControlRow
            title={say('screens.accountArea.profileSettings.preferTheBestCopy')}
            detail={say('screens.accountArea.profileSettings.whereALinkedServerHasABetter')}
            label={say('screens.accountArea.profileSettings.preferTheBestCopy')}
            isOn={profile.prefersBestCopy}
            onToggle={(isOn) => {
              keep({ prefersBestCopy: isOn });
            }}
          />
        ) : null}

        {canSkipIntros ? (
          <AControlRow
            title={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
            detail={say('screens.accountArea.profileSettings.jumpsPastAnEpisodesIntro')}
            label={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
            isOn={profile.skipsIntros}
            onToggle={(isOn) => {
              keep({ skipsIntros: isOn });
            }}
          />
        ) : null}

        {canShowOnScreen ? (
          <AControlRow
            title={say('common.whosOnScreen')}
            detail={say('common.whosOnScreen.showWhenPaused')}
            label={say('common.whosOnScreen')}
            isOn={profile.showsOnScreen}
            onToggle={(isOn) => {
              keep({ showsOnScreen: isOn });
            }}
          />
        ) : null}
      </AGroup>

      {refusal === null ? null : <Words tone="danger">{refusal}</Words>}
    </>
  );
};

TheWhileWatching.displayName = 'TheWhileWatching';

export { TheWhileWatching };
