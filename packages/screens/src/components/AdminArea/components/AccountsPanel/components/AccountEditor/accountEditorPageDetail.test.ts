import { describe, expect, it } from "vitest";
import { accountEditorPageDetail } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/accountEditorPageDetail";

describe("accountEditorPageDetail", () => {
  it("says nothing for a page it does not know", () => {
    expect(accountEditorPageDetail("appearance")).toBeNull();
  });
});
