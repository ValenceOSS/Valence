import { describe, expect, it } from "vitest";
import { aCatalogueEntry } from "@ValenceClient/testing/aCatalogueEntry";
import { countTitleStatuses } from "@ValenceClient/requests/countTitleStatuses";

describe("countTitleStatuses", () => {
  it("counts each status, none where there are none", () => {
    expect(
      countTitleStatuses([
        aCatalogueEntry({ status: "failed" }),
        aCatalogueEntry({ status: "failed" }),
        aCatalogueEntry({ status: "library" }),
        aCatalogueEntry({ status: "gone" }),
      ]),
    ).toEqual({
      library: 1,
      downloading: 0,
      queued: 0,
      missing: 0,
      toApprove: 0,
      failed: 2,
      gone: 1,
      notFollowed: 0,
    });
  });
});
