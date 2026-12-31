import { toMessage } from "@ValenceI18n/toMessage";
import { describe, expect, it } from "vitest";
import { describeSeasonBadge } from "@ValenceClient/requests/describeSeasonBadge";
import type { RequestItem } from "@ValenceContracts/schemas/MediaRequest";

const episode = (state: RequestItem["state"], airDate = "2026-01-01"): RequestItem => ({
  id: "6ba7b810-9dad-11d1-80b4-000000000001",
  musicBrainzId: null,
  season: 1,
  episode: 1,
  title: "Pilot",
  airDate,
  state,
  problem: null,
  problemCode: null,
  releaseTitle: null,
  downloadId: null,
  filePath: null,
  score: null,
  downloadedBytes: null,
  downloadSeconds: null,
  isFollowed: true,
  lastSearchedAt: null,
  updatedAt: "2026-09-19T00:00:00.000Z",
});

const TODAY = "2026-09-20";

describe("describeSeasonBadge", () => {
  it("says a season with every episode here is available", () => {
    expect(describeSeasonBadge([episode("available"), episode("available")], TODAY)).toMatchObject({
      label: "In the library",
      tone: "success",
    });
  });

  it("says what is on its way, and counts what is here", () => {
    expect(
      describeSeasonBadge([episode("available"), episode("downloading"), episode("wanted")], TODAY),
    ).toMatchObject({ label: "Downloading", detail: "1 of 3 available" });
  });

  it("says a season is being searched for while that is all it is doing", () => {
    expect(
      describeSeasonBadge([episode("available"), episode("searching"), episode("wanted")], TODAY),
    ).toMatchObject({ label: "Searching", detail: "1 of 3 available" });
    expect(describeSeasonBadge([episode("searching"), episode("downloading")], TODAY).label).toBe(
      "Downloading",
    );
  });

  it("says a season is wanted where an episode could not be found", () => {
    expect(describeSeasonBadge([episode("available"), episode("failed")], TODAY).label).toBe(
      "Missing",
    );
  });

  it("tells a season that has not aired from one waiting to be searched for", () => {
    expect(describeSeasonBadge([episode("waiting", "2027-01-01")], TODAY).label).toBe(
      "Not out yet",
    );
    expect(describeSeasonBadge([episode("waiting")], TODAY).label).toBe("Queued to search");
  });

  it("says a season’s files are missing where nothing else is to be found", () => {
    const gone = { ...episode("failed"), problem: toMessage("common.noLongerInTheLibrary") };

    expect(describeSeasonBadge([gone, gone], TODAY)).toMatchObject({
      label: "Files missing",
      detail: "0 of 2 available",
    });
    expect(describeSeasonBadge([gone, episode("failed")], TODAY).label).toBe("Missing");
  });
});
