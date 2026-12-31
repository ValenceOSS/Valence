import { useState } from "react";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { ACardHead } from "@ValenceMobile/components/ACardHead/ACardHead";
import { GROUPS_SEE_THROUGH } from "@ValenceMobile/components/AGroup/GROUPS_SEE_THROUGH";
import { AnAccountPanel } from "@ValenceMobile/components/TheAccount/components/AnAccountPanel/AnAccountPanel";
import { parentPanelOf } from "@ValenceMobile/components/TheAccount/parentPanelOf";
import { useScrollMemory } from "@ValenceMobile/components/TheAccount/useScrollMemory";
import { useAccountPanelHead } from "@ValenceMobile/components/TheAccount/useAccountPanelHead";
import type { TheAccountPageProps } from "@ValenceMobile/components/TheAccountPage/TheAccountPage.types";

/**
 * One part of the account on a page of its own, with a way back and its name at its head, since a
 * page with no artwork above it has no bar to name it in. A part with parts of its own, as the
 * profiles have, opens them here and steps back out of them one at a time.
 *
 * @param panel - Which part, by its panel id.
 * @param onBack - Told to go back to the account tab.
 * @param onWatch - Told to play something from the history, and from where.
 * @param onRead - Told to open a book from the history.
 */
const TheAccountPage = ({ panel, onBack, onWatch, onRead }: TheAccountPageProps) => {
  const [shown, setShown] = useState(panel);
  const [shownAt, setShownAt] = useState(0);
  const memory = useScrollMemory();

  const show = (next: string, isAhead: boolean) => {
    setShownAt(memory.leave(shown, next, isAhead).at);
    setShown(next);
  };
  const { title, detail } = useAccountPanelHead(shown);
  const goBack = () => {
    const parent = parentPanelOf(shown);

    if (parent === null) {
      onBack();

      return;
    }

    show(parent, false);
  };

  return (
    <GROUPS_SEE_THROUGH.Provider value>
      <Screen
        scrolls
        title={title}
        onBack={goBack}
        showing={{ name: shown, at: shownAt }}
        onScrolledTo={memory.onScrolledTo}
      >
        <ACardHead title={title} {...(detail === null ? {} : { detail })} />
        <AnAccountPanel
          panel={shown}
          onBack={goBack}
          onOpen={(next) => {
            show(next, true);
          }}
          onWatch={onWatch}
          onRead={onRead}
        />
      </Screen>
    </GROUPS_SEE_THROUGH.Provider>
  );
};

TheAccountPage.displayName = "TheAccountPage";

export { TheAccountPage };
