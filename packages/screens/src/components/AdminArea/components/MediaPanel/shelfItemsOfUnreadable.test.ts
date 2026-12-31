import { describe, expect, it } from "vitest";
import { shelfItemsOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/shelfItemsOfUnreadable";

const fileAt = (path: string, message: string, isFolder = false) => ({
  path,
  libraryId: "music",
  libraryName: "Music",
  reason: { code: null, message, values: {} },
  atMs: Date.UTC(2026, 11, 3),
  isFolder,
  sizeBytes: isFolder ? null : 1000,
});

describe("shelfItemsOfUnreadable", () => {
  it("keeps the files of one folder together, each named by its own name and saying only why", () => {
    const [album] = shelfItemsOfUnreadable(
      [
        fileAt("/music/Artist/Album/01 - One.flac", "This file looks damaged."),
        fileAt("/music/Artist/Album/02 - Two.m4a", "There’s no sound in it."),
      ],
      "/music",
      true,
    );

    expect(album).toMatchObject({
      id: "unreadable-folder:/music/Artist/Album",
      name: "Album",
      detail: "Files that couldn’t be read: 2",
      place: { shown: "Artist/Album", folder: "/music/Artist/Album" },
      readAgain: ["/music/Artist/Album/01 - One.flac", "/music/Artist/Album/02 - Two.m4a"],
      sizeBytes: 2000,
    });
    expect(album?.children?.map((file) => [file.name, file.detail, file.place])).toStrictEqual([
      ["01 - One.flac", "This file looks damaged.", null],
      ["02 - Two.m4a", "There’s no sound in it.", null],
    ]);
  });

  it("keeps a file alone in its folder, and a folder that could not be opened, a row of their own", () => {
    const rows = shelfItemsOfUnreadable(
      [
        fileAt("/music/Artist/Single/01 - One.flac", "This file is empty."),
        fileAt("/music/Locked", "Valence isn’t allowed to open this folder.", true),
      ],
      "/music",
      true,
    );

    expect(rows.map((row) => [row.id, row.children, row.readAgain])).toStrictEqual([
      [
        "unreadable:/music/Artist/Single/01 - One.flac",
        undefined,
        ["/music/Artist/Single/01 - One.flac"],
      ],
      ["unreadable:/music/Locked", undefined, ["/music/Locked"]],
    ]);
  });
});
