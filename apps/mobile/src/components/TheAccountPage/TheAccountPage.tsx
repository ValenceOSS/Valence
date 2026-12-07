import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { ACardHead } from '@ValenceMobile/components/ACardHead/ACardHead';
import { GROUPS_SEE_THROUGH } from '@ValenceMobile/components/AGroup/GROUPS_SEE_THROUGH';
import { AnAccountPanel } from '@ValenceMobile/components/TheAccount/components/AnAccountPanel/AnAccountPanel';
import { useAccountPanelHead } from '@ValenceMobile/components/TheAccount/useAccountPanelHead';
import type { TheAccountPageProps } from './TheAccountPage.types';

/**
 * One part of the account on a page of its own, with a way back and its name at its head, since a
 * page with no artwork above it has no bar to name it in.
 *
 * @param panel - Which part, by its panel id.
 * @param onBack - Told to go back to the account tab.
 * @param onWatch - Told to play something from the history, and from where.
 * @param onRead - Told to open a book from the history.
 */
const TheAccountPage = ({ panel, onBack, onWatch, onRead }: TheAccountPageProps) => {
  const { title, detail } = useAccountPanelHead(panel);

  return (
    <GROUPS_SEE_THROUGH.Provider value>
      <Screen scrolls title={title} onBack={onBack}>
        <ACardHead title={title} {...(detail === null ? {} : { detail })} />
        <AnAccountPanel panel={panel} onBack={onBack} onWatch={onWatch} onRead={onRead} />
      </Screen>
    </GROUPS_SEE_THROUGH.Provider>
  );
};

TheAccountPage.displayName = 'TheAccountPage';

export { TheAccountPage };
