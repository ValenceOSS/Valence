import { CHOSEN_THIS_LAUNCH } from "@ValenceClient/profiles/CHOSEN_THIS_LAUNCH";
import { forgetChosenThisLaunch } from "@ValenceClient/profiles/forgetChosenThisLaunch";
import { launchStore } from "@ValenceClient/profiles/launchStore";
import { TABS_SAY } from "@ValenceClient/profiles/TABS_SAY";
import type { TabsChannel } from "@ValenceClient/profiles/TabsChannel";

const WAITS_FOR_AN_ANSWER_MS = 300;

/**
 * Works out, as a tab opens, whether it carries on the sitting in which somebody chose who is
 * watching, or starts a new one that should ask again. A reload carries on, and so does a tab
 * opened while another of this app is open; a tab opened with none — as a browser brings tabs back
 * after it was quit, along with what they kept for the sitting — starts again. Where the browser
 * cannot tell, the choice is kept, as it was before.
 *
 * @param channel - What the tabs of this app speak over, or nothing where the browser has none.
 * @param isReload - Whether this tab was reloaded.
 * @param waitsMs - How long to wait for another tab to answer.
 * @returns Once it is settled.
 */
const settleThisLaunch = async (
  channel: TabsChannel | null,
  isReload: boolean,
  waitsMs = WAITS_FOR_AN_ANSWER_MS,
): Promise<void> => {
  if (channel === null || isReload || launchStore().read(CHOSEN_THIS_LAUNCH) === null) {
    return;
  }

  const isAnswered = await new Promise<boolean>((resolve) => {
    let stop: () => void = () => undefined;
    const giveUp = setTimeout(() => {
      stop();
      resolve(false);
    }, waitsMs);

    stop = channel.hear((said) => {
      if (said === TABS_SAY.here) {
        clearTimeout(giveUp);
        stop();
        resolve(true);
      }
    });

    channel.post(TABS_SAY.anyoneThere);
  });

  if (!isAnswered) {
    forgetChosenThisLaunch();
  }
};

export { settleThisLaunch };
