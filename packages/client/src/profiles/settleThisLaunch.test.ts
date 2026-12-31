import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { aFakeTabs } from "@ValenceClient/testing/aFakeTabs";
import { answerOtherTabs, SETTLED_AFTER_MS } from "@ValenceClient/profiles/answerOtherTabs";
import { CHOSEN_THIS_LAUNCH } from "@ValenceClient/profiles/CHOSEN_THIS_LAUNCH";
import { launchStore } from "@ValenceClient/profiles/launchStore";
import { settleThisLaunch } from "@ValenceClient/profiles/settleThisLaunch";

beforeEach(() => {
  installPlatform(aFakePlatform({ thisLaunch: aFakePlatform().store }));
  launchStore().write(CHOSEN_THIS_LAUNCH, "acc-1");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("settleThisLaunch", () => {
  it("asks again where no other tab of the app is open, as after the browser was quit", async () => {
    await settleThisLaunch(aFakeTabs().open(), false, 10);

    expect(launchStore().read(CHOSEN_THIS_LAUNCH)).toBeNull();
  });

  it("keeps who is watching for a tab opened beside one that has been open a while", async () => {
    let at = 0;
    const tabs = aFakeTabs();

    answerOtherTabs(tabs.open(), () => at);
    at = SETTLED_AFTER_MS;

    await settleThisLaunch(tabs.open(), false, 50);

    expect(launchStore().read(CHOSEN_THIS_LAUNCH)).toBe("acc-1");
  });

  it("asks again where the only other tabs opened at the same moment, as a restored browser opens them", async () => {
    const tabs = aFakeTabs();

    answerOtherTabs(tabs.open(), () => 0);

    await settleThisLaunch(tabs.open(), false, 10);

    expect(launchStore().read(CHOSEN_THIS_LAUNCH)).toBeNull();
  });

  it("keeps who is watching through a reload", async () => {
    await settleThisLaunch(aFakeTabs().open(), true, 10);

    expect(launchStore().read(CHOSEN_THIS_LAUNCH)).toBe("acc-1");
  });

  it("keeps who is watching where the browser has no way for tabs to speak", async () => {
    await settleThisLaunch(null, false, 10);

    expect(launchStore().read(CHOSEN_THIS_LAUNCH)).toBe("acc-1");
  });

  it("asks nothing of the other tabs where nobody had chosen", async () => {
    const tab = aFakeTabs().open();
    const post = vi.spyOn(tab, "post");

    launchStore().forget(CHOSEN_THIS_LAUNCH);
    await settleThisLaunch(tab, false, 10);

    expect(post).not.toHaveBeenCalled();
  });
});
