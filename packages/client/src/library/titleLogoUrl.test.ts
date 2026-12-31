import { describe, expect, it } from "vitest";
import { artworkRevisions } from "@ValenceClient/library/artworkRevisions";
import { titleLogoUrl } from "@ValenceClient/library/titleLogoUrl";

describe("titleLogoUrl", () => {
  it("marks it as the full-size logo, so a browser holding the smaller one asks again", () => {
    expect(titleLogoUrl("abc")).toBe("/api/media/abc/image/logo?at=full");
  });

  it("keeps the full-size mark beside a new address for changed artwork", () => {
    artworkRevisions.bump(["changed-logo"], () => 3);

    expect(titleLogoUrl("changed-logo")).toBe("/api/media/changed-logo/image/logo?v=3&at=full");
  });
});
