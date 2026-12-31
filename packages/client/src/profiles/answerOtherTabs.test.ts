import { describe, expect, it, vi } from "vitest";
import { aFakeTabs } from "@ValenceClient/testing/aFakeTabs";
import { answerOtherTabs, SETTLED_AFTER_MS } from "@ValenceClient/profiles/answerOtherTabs";
import { TABS_SAY } from "@ValenceClient/profiles/TABS_SAY";

describe("answerOtherTabs", () => {
  it("answers a tab asking whether any is open, once it has been open a moment", async () => {
    let at = 0;
    const tabs = aFakeTabs();
    const asking = tabs.open();
    const heard = vi.fn();

    asking.hear(heard);
    answerOtherTabs(tabs.open(), () => at);

    asking.post(TABS_SAY.anyoneThere);
    await Promise.resolve();
    expect(heard).not.toHaveBeenCalled();

    at = SETTLED_AFTER_MS;
    asking.post(TABS_SAY.anyoneThere);
    await vi.waitFor(() => {
      expect(heard).toHaveBeenCalledWith(TABS_SAY.here);
    });
  });

  it("stops answering once told to", async () => {
    const tabs = aFakeTabs();
    const asking = tabs.open();
    const heard = vi.fn();

    asking.hear(heard);
    answerOtherTabs(tabs.open(), () => SETTLED_AFTER_MS)();
    asking.post(TABS_SAY.anyoneThere);
    await Promise.resolve();
    await Promise.resolve();

    expect(heard).not.toHaveBeenCalled();
  });
});
