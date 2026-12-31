import { afterEach, describe, expect, it } from "vitest";
import { thePageScroller } from "@ValenceLabs/core/functions/thePageScroller";

afterEach(() => {
  delete document.documentElement.dataset["valenceScroller"];
});

describe("thePageScroller", () => {
  it("is the body where the page is marked as scrolling there, and the window otherwise", () => {
    expect(thePageScroller()).toBeNull();

    document.documentElement.dataset["valenceScroller"] = "body";

    expect(thePageScroller()).toBe(document.body);
  });
});
