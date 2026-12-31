import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { hasRequestFailed } from "@ValenceContracts/functions/hasRequestFailed";
import type { RequestItem } from "@ValenceContracts/schemas/MediaRequest";

/**
 * An episode a request could not get, or that left the library.
 */
const anEpisode = (problem: RequestItem["problem"]): RequestItem => ({
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  musicBrainzId: null,
  season: 1,
  episode: 1,
  title: "An Episode",
  airDate: null,
  state: "failed",
  problem,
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

describe("hasRequestFailed", () => {
  it("leaves out a request whose title only left the library", () => {
    const gone = anEpisode(toMessage("common.noLongerInTheLibrary"));

    expect(hasRequestFailed({ state: "failed", problem: null, items: [gone] })).toBe(false);
    expect(
      hasRequestFailed({ state: "failed", problem: null, items: [gone, anEpisode(null)] }),
    ).toBe(true);
    expect(hasRequestFailed({ state: "failed", problem: null, items: [] })).toBe(true);
    expect(hasRequestFailed({ state: "wanted", problem: null, items: [] })).toBe(false);
  });

  it("counts a request with a problem of its own, though its title has left the library", () => {
    const problem = toMessage("common.noLongerInTheLibrary");
    const items = [anEpisode(problem)];

    expect(hasRequestFailed({ state: "failed", problem, items })).toBe(false);
    expect(
      hasRequestFailed({ state: "failed", problem: verbatimMessage("It is not answering"), items }),
    ).toBe(true);
  });
});
