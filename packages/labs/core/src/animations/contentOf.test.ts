import { describe, expect, it } from "vitest";
import { contentOf } from "@ValenceLabs/core/animations/contentOf";

describe("contentOf", () => {
  it("leaves out the highlight pill", () => {
    const popup = document.createElement("div");
    popup.innerHTML = '<span class="dd-hl"></span><div>One</div><div>Two</div>';
    expect(contentOf(popup).map((c) => c.textContent)).toEqual(["One", "Two"]);
  });
});
