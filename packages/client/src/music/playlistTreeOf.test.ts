import { describe, expect, it } from "vitest";
import { playlistTreeOf } from "@ValenceClient/music/playlistTreeOf";
import type { PlaylistSummary } from "@ValenceContracts/schemas/Playlist";

const aPlaylist = (id: string, name: string): PlaylistSummary => ({
  id,
  name,
  description: null,
  isShared: false,
  isOrdered: false,
  isMine: true,
  owner: null,
  entryCount: 1,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 60,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  catalogueUrl: null,
  isPreview: false,
  isSmart: false,
  rules: null,
  updatedAt: "2026-01-01T00:00:00.000Z",
});

const GYM = aPlaylist("00000000-0000-4000-8000-0000000000a1", "Gym");
const RUNS = aPlaylist("00000000-0000-4000-8000-0000000000a2", "Runs");
const CHILL = aPlaylist("00000000-0000-4000-8000-0000000000a3", "Chill");

const MOVING = { id: "00000000-0000-4000-8000-0000000000f1", parentId: null, name: "Moving" };
const CARDIO = {
  id: "00000000-0000-4000-8000-0000000000f2",
  parentId: MOVING.id,
  name: "Cardio",
};

describe("playlistTreeOf", () => {
  it("files playlists in folders within folders, counting all the way down, and the rest at the top", () => {
    const tree = playlistTreeOf([GYM, RUNS, CHILL], {
      folders: [MOVING, CARDIO],
      filed: [
        { playlistId: GYM.id, folderId: MOVING.id },
        { playlistId: RUNS.id, folderId: CARDIO.id },
      ],
    });

    expect(tree.playlists).toEqual([CHILL]);
    expect(tree.folders[0]).toMatchObject({ folder: MOVING, playlists: [GYM], count: 2 });
    expect(tree.folders[0]?.folders[0]).toMatchObject({ folder: CARDIO, playlists: [RUNS] });
  });

  it("puts a playlist filed in a folder that is gone back at the top", () => {
    expect(
      playlistTreeOf([GYM], {
        folders: [],
        filed: [{ playlistId: GYM.id, folderId: MOVING.id }],
      }).playlists,
    ).toEqual([GYM]);
  });

  it("sorts folders by name", () => {
    const tree = playlistTreeOf([], {
      folders: [
        { ...MOVING, name: "Zzz" },
        { ...CARDIO, parentId: null, name: "Aaa" },
      ],
      filed: [],
    });

    expect(tree.folders.map((one) => one.folder.name)).toEqual(["Aaa", "Zzz"]);
  });
});
