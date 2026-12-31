import { describe, expect, it } from "vitest";
import { cityCoverUrl } from "@ValenceClient/music/cityCoverUrl";

describe("cityCoverUrl", () => {
  it("reads a city’s photograph by its name", () => {
    expect(cityCoverUrl("New York City")).toBe("/api/music/editors/cities/New%20York%20City");
  });
});
