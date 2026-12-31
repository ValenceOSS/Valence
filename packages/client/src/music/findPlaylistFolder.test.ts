import { describe, expect, it } from "vitest";
import { findPlaylistFolder } from "@ValenceClient/music/findPlaylistFolder";

const INNER = {
  folder: { id: "inner", parentId: "outer", name: "Inner" },
  folders: [],
  playlists: [],
  count: 0,
};
const OUTER = {
  folder: { id: "outer", parentId: null, name: "Outer" },
  folders: [INNER],
  playlists: [],
  count: 0,
};

describe("findPlaylistFolder", () => {
  it("finds a folder however deep it sits, and nothing where it is not there", () => {
    expect(findPlaylistFolder([OUTER], "inner")).toBe(INNER);
    expect(findPlaylistFolder([OUTER], "outer")).toBe(OUTER);
    expect(findPlaylistFolder([OUTER], "gone")).toBeNull();
  });
});
