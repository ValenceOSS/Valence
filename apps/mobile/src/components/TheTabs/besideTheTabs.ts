import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { TABS_AT_MOST } from "@ValenceMobile/components/TheTabs/TABS_AT_MOST";
import type { ABesideTheTabs } from "@ValenceMobile/components/TheTabs/besideTheTabs.types";

const AROUND_THE_TABS = 12;

const TABS_HIGH = 58;

const TABS_SINK_BY = 16;

const PLAYER_AT_MOST = 400;

const PLAYER_AT_LEAST = 280;

/**
 * Where what is playing sits beside the tabs along the foot of a screen wide enough for both: just
 * before the tabs, which keep to the middle, and lined up with them, rather than stacked over them.
 *
 * @param wide - How wide the screen is.
 * @param below - How much of the foot of the screen is kept clear of content.
 * @returns Where the player starts and how wide it is, and how far above the foot of the screen the
 *   middle of the tabs is; nothing where there is too little room before the tabs, and the player
 *   goes above them.
 */
const besideTheTabs = (wide: number, below: number): ABesideTheTabs | null => {
  const tabsFrom = (wide - TABS_AT_MOST) / 2;
  const playerWide = Math.min(PLAYER_AT_MOST, tabsFrom - AROUND_THE_TABS - SCREEN_EDGE_DRAWN);

  if (playerWide < PLAYER_AT_LEAST) {
    return null;
  }

  return {
    playerFrom: Math.round(tabsFrom - AROUND_THE_TABS - playerWide),
    playerWide,
    middle: Math.max(below - TABS_SINK_BY, AROUND_THE_TABS) + TABS_HIGH / 2,
  };
};

export { besideTheTabs };
