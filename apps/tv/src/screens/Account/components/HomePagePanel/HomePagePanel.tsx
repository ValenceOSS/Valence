import { Alert } from 'react-native';
import { leavingOff } from '@ValenceClient/home/leavingOff';
import { useOriginOf } from '@ValenceClient/linking/useOriginOf';
import { ChoicePanel } from '@ValenceTv/components/ChoicePanel/ChoicePanel';
import { useMenuToClose } from '@ValenceTv/navigation/useMenuToClose';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import type { HomePagePanelProps } from './HomePagePanel.types';
import { say } from '@ValenceI18n/say';

/**
 * The libraries ticked where they show on the home page, or the genres ticked where they are kept
 * off it, in the panel down the right, each pressed turning it over and the panel staying open
 * until Menu closes it.
 *
 * @param list - Which list to show.
 * @param onClose - Told to put the panel away.
 */
const HomePagePanel = ({ list, onClose }: HomePagePanelProps) => {
  const { preferences, libraries, genres, change } = useHomePageChoices();
  const originOf = useOriginOf();

  useMenuToClose(onClose);

  if (preferences === null) {
    return null;
  }

  const sayWhetherKept = (isKept: boolean) => {
    if (!isKept) {
      Alert.alert(say('common.homePage'), say('common.couldNotSaveYourHomePage'));
    }
  };

  if (list === 'libraries') {
    const isAnyLinked = libraries.some((library) => library.linkedServerId !== null);

    return (
      <ChoicePanel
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

  return (
    <ChoicePanel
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
};

HomePagePanel.displayName = 'HomePagePanel';

export { HomePagePanel };
