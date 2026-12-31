import { describe, expect, it } from "vitest";
import { moveProfile } from "@ValenceScreens/components/AdminArea/components/ProfilesPanel/moveProfile";

const PROFILES = [
  { id: "uhd", kind: "video" as const },
  { id: "flac", kind: "music" as const },
  { id: "hd", kind: "video" as const },
];

describe("moveProfile", () => {
  it("says nothing where there is no place to move to", () => {
    expect(moveProfile(PROFILES, "uhd", -1)).toBeNull();
    expect(moveProfile(PROFILES, "flac", 1)).toBeNull();
    expect(moveProfile(PROFILES, "nowhere", 1)).toBeNull();
  });
});
