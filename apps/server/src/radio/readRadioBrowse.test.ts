import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readRadioBrowse } from "@ValenceServer/radio/readRadioBrowse";

describe("readRadioBrowse", () => {
  it("reads the directory’s busiest tags and countries", async () => {
    const web = aWebThatAnswers({
      "/tags?": [{ name: "pop" }, null, { name: "rock" }],
      "/countries?": [
        { name: "Germany", iso_3166_1: "DE" },
        { name: "Nowhere", iso_3166_1: "" },
      ],
    });

    await expect(readRadioBrowse(web)).resolves.toEqual({
      tags: ["pop", "rock"],
      countries: [{ code: "DE", name: "Germany" }],
    });
  });

  it("reads nothing where the directory does not answer", async () => {
    await expect(readRadioBrowse(aWebThatAnswers({}))).resolves.toEqual({
      tags: [],
      countries: [],
    });
  });
});
