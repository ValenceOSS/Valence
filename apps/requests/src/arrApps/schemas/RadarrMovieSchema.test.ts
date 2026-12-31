import { describe, expect, it } from "vitest";
import { RadarrMovieSchema } from "@ValenceRequests/arrApps/schemas/RadarrMovieSchema";

describe("RadarrMovieSchema", () => {
  it("reads a film still missing, which has no file", () => {
    expect(
      RadarrMovieSchema.parse({
        id: 13,
        tmdbId: 693_134,
        title: "Dune: Part Two",
        monitored: true,
      }),
    ).toMatchObject({ hasFile: false });
  });
});
