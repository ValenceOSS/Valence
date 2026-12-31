import { describe, expect, it } from "vitest";
import { nameEpisodeOnTheWay } from "@ValenceClient/requests/nameEpisodeOnTheWay";

describe("nameEpisodeOnTheWay", () => {
  it("names each way an episode can be on its way", () => {
    expect(nameEpisodeOnTheWay("awaitingApproval")).toBe("Waiting for approval");
    expect(nameEpisodeOnTheWay("requested")).toBe("Requested");
    expect(nameEpisodeOnTheWay("downloading")).toBe("Downloading");
  });
});
