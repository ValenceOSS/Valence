import { afterEach, describe, expect, it } from "vitest";
import { forgetToasts } from "@ValenceLabs/core/components/Toast/forgetToasts";
import { live } from "@ValenceLabs/core/components/Toast/live";

afterEach(() => {
  live.clear();
});

describe("forgetToasts", () => {
  it("forgets only the toasts that were up where the toaster went", () => {
    live.set("cast", "player");
    live.set("saved", "page");
    forgetToasts("player");
    expect(live.has("cast")).toBe(false);
    expect(live.get("saved")).toBe("page");
  });
});
