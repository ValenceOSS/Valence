import { useState } from 'react';
import { Alert } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { STILL_WATCHING_CHOICES } from '@ValenceClient/profiles/STILL_WATCHING_CHOICES';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import { ChoicePanel } from '@ValenceTv/components/ChoicePanel/ChoicePanel';
import { useMenuToClose } from '@ValenceTv/navigation/useMenuToClose';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type { WhileWatchingPanelProps } from './WhileWatchingPanel.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const STILL_WATCHING = 'stillWatching';

/**
 * What happens while the profile watching watches, in the panel down the right — skipping intros,
 * asking whether it is still watching, preferring the best version where there is a linked server —
 * each saved at once, with Menu
 * going back a step and then closing.
 *
 * @param onClose - Told to put the panel away.
 */
const WhileWatchingPanel = ({ onClose }: WhileWatchingPanelProps) => {
  const watching = useQuery(profileQueries.watching());
  const canSkipIntros = useServerHas('playback.skipsIntros') === true;
  const hasLinkedServers = useHasLinkedServers();
  const change = useProfileChange();
  const [isChoosingHowOften, setIsChoosingHowOften] = useState(false);
  const [hasChosenHowOften, setHasChosenHowOften] = useState(false);
  const profile = watching.data ?? null;

  useMenuToClose(
    isChoosingHowOften
      ? () => {
          setIsChoosingHowOften(false);
          setHasChosenHowOften(true);
        }
      : onClose,
  );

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

  const howOften =
    profile.askStillWatchingAfter === STILL_WATCHING_OFF
      ? 'off'
      : profile.askStillWatchingAfter.toString();

  if (isChoosingHowOften) {
    return (
      <ChoicePanel
        key="howOften"
        title={say('common.askIfYouAreStillWatching')}
        onClose={onClose}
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
          setIsChoosingHowOften(false);
          setHasChosenHowOften(true);
        }}
      />
    );
  }

  return (
    <ChoicePanel
      key="whileWatching"
      title={say('common.playback')}
      onClose={onClose}
      {...(hasChosenHowOften ? { startsOn: STILL_WATCHING } : {})}
      choices={[
        ...(canSkipIntros
          ? [
              {
                id: 'skipsIntros',
                label: say('screens.accountArea.profileSettings.skipIntrosAutomatically'),
                detail: profile.skipsIntros ? say('common.on') : say('common.off'),
                isSet: profile.skipsIntros,
                isCurrent: false,
              },
            ]
          : []),
        {
          id: STILL_WATCHING,
          label: say('common.askIfYouAreStillWatching'),
          detail:
            howOften === 'off'
              ? say('common.never')
              : sayCount('common.count.episodes', profile.askStillWatchingAfter),
          isSet: howOften !== 'off',
          isCurrent: false,
        },
        ...(hasLinkedServers
          ? [
              {
                id: 'prefersBestCopy',
                label: say('screens.accountArea.profileSettings.preferTheBestCopy'),
                detail: profile.prefersBestCopy ? say('common.on') : say('common.off'),
                isSet: profile.prefersBestCopy,
                isCurrent: false,
              },
            ]
          : []),
      ]}
      onChoose={(id) => {
        if (id === STILL_WATCHING) {
          setIsChoosingHowOften(true);
        } else if (id === 'skipsIntros') {
          keep({ skipsIntros: !profile.skipsIntros });
        } else {
          keep({ prefersBestCopy: !profile.prefersBestCopy });
        }
      }}
    />
  );
};

WhileWatchingPanel.displayName = 'WhileWatchingPanel';

export { WhileWatchingPanel };
