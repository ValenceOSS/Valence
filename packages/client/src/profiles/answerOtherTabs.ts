import { TABS_SAY } from "@ValenceClient/profiles/TABS_SAY";
import type { TabsChannel } from "@ValenceClient/profiles/TabsChannel";

const SETTLED_AFTER_MS = 1500;

/**
 * Answers another tab of this app asking whether any is already open, so a tab opened beside one
 * keeps who is watching. A tab answers only once it has been open a moment, so tabs a browser
 * brings back together after it was quit, which all open at once, do not vouch for each other.
 *
 * @param channel - What the tabs of this app speak over.
 * @param now - The time, in milliseconds.
 * @returns A way to stop answering.
 */
const answerOtherTabs = (channel: TabsChannel, now: () => number = Date.now): (() => void) => {
  const openedAt = now();

  return channel.hear((said) => {
    if (said === TABS_SAY.anyoneThere && now() - openedAt >= SETTLED_AFTER_MS) {
      channel.post(TABS_SAY.here);
    }
  });
};

export { SETTLED_AFTER_MS, answerOtherTabs };
