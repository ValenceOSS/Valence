import { afterEach, describe, expect, it } from "vitest";
import {
  readOpenPlaylistFolders,
  saveOpenPlaylistFolders,
} from "@ValenceScreens/music/openPlaylistFolders";

afterEach(() => {
  window.localStorage.clear();
});

describe("openPlaylistFolders", () => {
  it("remembers which folders were left open, and none where nothing was kept", () => {
    expect(readOpenPlaylistFolders()).toEqual(new Set());

    saveOpenPlaylistFolders(new Set(["f1", "f2"]));

    expect(readOpenPlaylistFolders()).toEqual(new Set(["f1", "f2"]));
  });

  it("reads nothing from what is not a list of folders", () => {
    window.localStorage.setItem("valence.openPlaylistFolders", '{"no":1}');

    expect(readOpenPlaylistFolders()).toEqual(new Set());
  });
});
