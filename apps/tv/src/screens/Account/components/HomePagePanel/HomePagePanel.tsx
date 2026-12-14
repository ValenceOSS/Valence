import { useState } from 'react';
import { Alert } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { leavingOff } from '@ValenceClient/home/leavingOff';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { useOriginOf } from '@ValenceClient/linking/useOriginOf';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { ChoicePanel } from '@ValenceTv/components/ChoicePanel/ChoicePanel';
import { useMenuToClose } from '@ValenceTv/navigation/useMenuToClose';
import type { HomePagePanelProps } from './HomePagePanel.types';
import { say } from '@ValenceI18n/say';

type List = 'libraries' | 'genres';

const SEASONAL_ROWS = 'seasonalRows';

const READ_AGAIN = 'readAgain';

/**
 * What the home page of the profile watching shows, in the panel down the right — its libraries and
 * the genres it leaves off, each opening a list to tick, and its seasonal rows — each saved at once,
 * with Menu going back a step and then closing.
 *
 * @param onClose - Told to put the panel away.
 */
const HomePagePanel = ({ onClose }: HomePagePanelProps) => {
  const { preferences, isUnreadable, readAgain, libraries, genres, change } = useHomePageChoices();
  const hasSeasonalRows = useServerHas('library.seasonalFilms') === true;
  const watching = useQuery(profileQueries.watching());
  const changeProfile = useProfileChange();
  const originOf = useOriginOf();
  const [open, setOpen] = useState<List | null>(null);
  const [cameFrom, setCameFrom] = useState<List | null>(null);
  const profile = watching.data ?? null;

  useMenuToClose(
    open === null
      ? onClose
      : () => {
          setCameFrom(open);
          setOpen(null);
        },
  );

  const sayWhetherKept = (isKept: boolean) => {
    if (!isKept) {
      Alert.alert(say('common.homePage'), say('common.couldNotSaveYourHomePage'));
    }
  };

  if (open === 'libraries' && preferences !== null) {
    const isAnyLinked = libraries.some((library) => library.linkedServerId !== null);

    return (
      <ChoicePanel
        key="libraries"
        title={say('common.libraries')}
        onClose={onClose}
        isMultiple
        choices={libraries.map((library) => ({
          id: library.id,
          label: library.name,
          ...(isAnyLinked
            ? { detail: originOf(library.id)?.name ?? say('common.thisServer') }
            : {}),
          isCurrent: !preferences.leftOutLibraryIds.includes(library.id),
        }))}
        onChoose={(id) => {
          void change(leavingOff('library', id)).then(sayWhetherKept);
        }}
      />
    );
  }

  if (open === 'genres' && preferences !== null) {
    return (
      <ChoicePanel
        key="genres"
        title={say('common.genresToLeaveOff')}
        onClose={onClose}
        isMultiple
        choices={genres.map((genre) => ({
          id: genre,
          label: genre,
          isCurrent: preferences.leftOutGenres.includes(genre),
        }))}
        onChoose={(genre) => {
          void change(leavingOff('genre', genre)).then(sayWhetherKept);
        }}
      />
    );
  }

  const shown =
    preferences === null
      ? 0
      : libraries.filter((library) => !preferences.leftOutLibraryIds.includes(library.id)).length;

  return (
    <ChoicePanel
      key="homePage"
      title={say('common.homePage')}
      onClose={onClose}
      {...(cameFrom === null ? {} : { startsOn: cameFrom })}
      choices={[
        ...(isUnreadable
          ? [
              {
                id: READ_AGAIN,
                label: say('common.thatCouldNotBeRead'),
                detail: say('common.tryAgain'),
                isCurrent: false,
              },
            ]
          : []),
        ...(preferences === null || libraries.length === 0
          ? []
          : [
              {
                id: 'libraries',
                label: say('common.libraries'),
                detail:
                  shown === libraries.length
                    ? say('common.all')
                    : say('common.doneOfTotal', {
                        done: shown.toString(),
                        total: libraries.length.toString(),
                      }),
                isCurrent: false,
              },
            ]),
        ...(preferences === null || genres.length === 0
          ? []
          : [
              {
                id: 'genres',
                label: say('common.genresToLeaveOff'),
                detail:
                  preferences.leftOutGenres.length === 0
                    ? say('common.none')
                    : preferences.leftOutGenres.length.toString(),
                isSet: preferences.leftOutGenres.length > 0,
                isCurrent: false,
              },
            ]),
        ...(!hasSeasonalRows || profile === null
          ? []
          : [
              {
                id: SEASONAL_ROWS,
                label: say('screens.accountArea.profileSettings.seasonalRows'),
                detail: profile.showsSeasonalRows ? say('common.on') : say('common.off'),
                isSet: profile.showsSeasonalRows,
                isCurrent: false,
              },
            ]),
      ]}
      onChoose={(id) => {
        if (id === READ_AGAIN) {
          readAgain();
        } else if (id === SEASONAL_ROWS) {
          if (profile !== null) {
            void changeProfile({ showsSeasonalRows: !profile.showsSeasonalRows }).then(
              sayWhetherKept,
            );
          }
        } else {
          setOpen(id === 'libraries' ? 'libraries' : 'genres');
        }
      }}
    />
  );
};

HomePagePanel.displayName = 'HomePagePanel';

export { HomePagePanel };
