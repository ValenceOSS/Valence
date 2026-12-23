import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import type { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { STILL_WATCHING_CHOICES } from '@ValenceClient/profiles/STILL_WATCHING_CHOICES';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import { giveFocusTo } from '@ValenceTv/navigation/giveFocusTo';
import { ChoicePanel } from '@ValenceTv/components/ChoicePanel/ChoicePanel';
import { SettingGroup } from '@ValenceTv/components/SettingGroup/SettingGroup';
import { SettingRow } from '@ValenceTv/components/SettingRow/SettingRow';
import { AccountPane } from '@ValenceTv/screens/Account/components/AccountPane/AccountPane';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type { PlaybackPageProps } from './PlaybackPage.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * What happens while the profile watching watches, as a page of its account: skipping intros,
 * asking whether it is still watching, which opens a list of how often, and preferring the best
 * version where there is a linked server, each saved at once.
 *
 * @param onTop - Told when the remote lands on the page's first row.
 * @param onBelow - Told when the remote lands on any row beneath it.
 */
const PlaybackPage = ({ onTop, onBelow }: PlaybackPageProps) => {
  const watching = useQuery(profileQueries.watching());
  const canShowOnScreen = useServerHas('playback.onScreen') === true;
  const canSkipIntros = useServerHas('playback.skipsIntros') === true;
  const hasLinkedServers = useHasLinkedServers();
  const change = useProfileChange();
  const [isChoosingHowOften, setIsChoosingHowOften] = useState(false);
  const howOftenRow = useRef<View>(null);
  const profile = watching.data ?? null;

  if (profile === null) {
    return null;
  }

  const keep = (asked: ProfileChange) => {
    void change(asked).then((isKept) => {
      if (!isKept) {
        Alert.alert(say('common.playback'), say('common.thoseChangesWereNotSaved'));
      }
    });
  };

  const close = () => {
    giveFocusTo(howOftenRow.current);
    setIsChoosingHowOften(false);
  };

  const howOften =
    profile.askStillWatchingAfter === STILL_WATCHING_OFF
      ? 'off'
      : profile.askStillWatchingAfter.toString();

  return (
    <AccountPane
      title={say('common.playback')}
      onCloseList={close}
      list={
        isChoosingHowOften ? (
          <ChoicePanel
            title={say('common.askIfYouAreStillWatching')}
            onClose={close}
            choices={STILL_WATCHING_CHOICES.map((choice) => ({
              id: choice.id,
              label:
                choice.id === 'off'
                  ? choice.label
                  : sayCount('common.count.episodes', Number(choice.id)),
              isCurrent: choice.id === howOften,
            }))}
            onChoose={(id) => {
              keep({ askStillWatchingAfter: id === 'off' ? STILL_WATCHING_OFF : Number(id) });
              close();
            }}
          />
        ) : null
      }
    >
      <SettingGroup>
        {canSkipIntros ? (
          <SettingRow
            label={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
            hint={say('screens.accountArea.short.skipIntros')}
            detail={profile.skipsIntros ? say('common.on') : say('common.off')}
            isSet={profile.skipsIntros}
            onFocus={onTop}
            onPress={() => {
              keep({ skipsIntros: !profile.skipsIntros });
            }}
          />
        ) : null}

        <SettingRow
          ref={howOftenRow}
          label={say('common.askIfYouAreStillWatching')}
          hint={say('screens.accountArea.short.stillWatching')}
          detail={
            howOften === 'off'
              ? say('common.never')
              : sayCount('common.count.episodes', profile.askStillWatchingAfter)
          }
          isSet={howOften !== 'off'}
          opensAList
          onFocus={canSkipIntros ? onBelow : onTop}
          onPress={() => {
            setIsChoosingHowOften(true);
          }}
        />

        {hasLinkedServers ? (
          <SettingRow
            label={say('screens.accountArea.profileSettings.preferTheBestCopy')}
            hint={say('screens.accountArea.short.bestVersion')}
            detail={profile.prefersBestCopy ? say('common.on') : say('common.off')}
            isSet={profile.prefersBestCopy}
            onFocus={onBelow}
            onPress={() => {
              keep({ prefersBestCopy: !profile.prefersBestCopy });
            }}
          />
        ) : null}

        {canShowOnScreen ? (
          <SettingRow
            label={say('common.whosOnScreen')}
            hint={say('common.whosOnScreen.showWhenPaused')}
            detail={profile.showsOnScreen ? say('common.on') : say('common.off')}
            isSet={profile.showsOnScreen}
            onFocus={onBelow}
            onPress={() => {
              keep({ showsOnScreen: !profile.showsOnScreen });
            }}
          />
        ) : null}
      </SettingGroup>
    </AccountPane>
  );
};

PlaybackPage.displayName = 'PlaybackPage';

export { PlaybackPage };
