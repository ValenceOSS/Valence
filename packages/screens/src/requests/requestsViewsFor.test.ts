import { describe, expect, it } from "vitest";
import { requestsViewsFor } from "@ValenceScreens/requests/requestsViewsFor";

describe("requestsViewsFor", () => {
  it("offers only the views a library takes requests for, with Discover and your own, leaving music to its own section", () => {
    expect(requestsViewsFor(new Set(["film", "album"])).map((view) => view.id)).toEqual([
      "discover",
      "film:popular",
      "mine",
    ]);
  });
});
