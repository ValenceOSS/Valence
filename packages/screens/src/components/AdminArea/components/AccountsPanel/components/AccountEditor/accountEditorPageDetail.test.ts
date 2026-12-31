import { describe, expect, it } from "vitest";
import { accountEditorPageDetail } from "./accountEditorPageDetail";

describe("accountEditorPageDetail", () => {
  it("says nothing for a page it does not know", () => {
    expect(accountEditorPageDetail("appearance")).toBeNull();
  });
});
