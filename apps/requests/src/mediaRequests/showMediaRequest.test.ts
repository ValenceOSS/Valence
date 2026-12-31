import { describe, expect, it } from "vitest";
import { MediaRequestSchema } from "@ValenceContracts/schemas/MediaRequest";
import { aMediaRequest } from "@ValenceRequests/testing/aMediaRequest";
import { aRequestItem } from "@ValenceRequests/testing/aRequestItem";
import { showMediaRequest } from "@ValenceRequests/mediaRequests/showMediaRequest";

describe("showMediaRequest", () => {
  it("shows a request as the contract says, episodes in order", () => {
    const shown = showMediaRequest(aMediaRequest({ kind: "series" }), [
      aRequestItem({ id: "2c6a7e2b-3d4f-4a5b-9c8d-7e6f5a4b3c2d", season: 1, episode: 2 }),
      aRequestItem({ season: 1, episode: 1, state: "downloading" }),
    ]);

    expect(MediaRequestSchema.parse(shown)).toEqual(shown);
    expect(shown.items.map((item) => item.episode)).toEqual([1, 2]);
    expect(shown.state).toBe("downloading");
    expect(shown.requestedBy).toEqual({ id: "someone", name: "Someone", askingProfile: null });
  });

  it("says the day a film is held until, and none for a series", () => {
    expect(showMediaRequest(aMediaRequest(), [aRequestItem()]).releaseDate).toBe("2021-12-03");
    expect(
      showMediaRequest(aMediaRequest({ kind: "series" }), [aRequestItem({ season: 1, episode: 1 })])
        .releaseDate,
    ).toBeNull();
  });

  it("says each of a film’s release days, for a calendar to show", () => {
    expect(showMediaRequest(aMediaRequest(), [aRequestItem()]).releaseDates).toEqual({
      theatrical: "2021-10-22",
      digital: "2021-12-03",
      physical: "2022-01-11",
    });
  });
});
