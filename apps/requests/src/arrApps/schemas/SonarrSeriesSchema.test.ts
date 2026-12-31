import { describe, expect, it } from "vitest";
import { SonarrSeriesSchema } from "@ValenceRequests/arrApps/schemas/SonarrSeriesSchema";

describe("SonarrSeriesSchema", () => {
  it("reads a series from a lookup, which has no id yet", () => {
    expect(
      SonarrSeriesSchema.parse({ title: "Severance", tvdbId: 371_980, remotePoster: "x" }),
    ).toMatchObject({ id: 0, seasons: [], monitored: false });
  });
});
