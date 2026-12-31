import { describe, expect, it } from "vitest";
import { describeMissingEpisode } from "@ValenceClient/library/describeMissingEpisode";

describe("describeMissingEpisode", () => {
  it("says an episode nobody asked for is not in any library", () => {
    expect(describeMissingEpisode("Aired 10 Oct 2024", null)).toBe(
      "Not in any library · Aired 10 Oct 2024",
    );
    expect(describeMissingEpisode("", null)).toBe("Not in any library");
  });

  it("says how far an episode somebody asked for has got", () => {
    expect(describeMissingEpisode("Aired 10 Oct 2024", "awaitingApproval")).toBe(
      "Waiting for approval · Aired 10 Oct 2024",
    );
    expect(describeMissingEpisode("Aired 10 Oct 2024", "requested")).toBe(
      "Requested · Aired 10 Oct 2024",
    );
    expect(describeMissingEpisode("Aired 10 Oct 2024", "downloading")).toBe(
      "Downloading · Aired 10 Oct 2024",
    );
    expect(describeMissingEpisode("", "downloading")).toBe("Downloading");
  });
});
