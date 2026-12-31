import { describe, expect, it } from "vitest";
import {
  ChangePlaylistFolderSchema,
  CreatePlaylistFolderSchema,
} from "@ValenceContracts/schemas/PlaylistFolder";

describe("PlaylistFolder", () => {
  it("makes a folder at the top where no parent is named, trimming its name", () => {
    expect(CreatePlaylistFolderSchema.parse({ name: "  Workouts " })).toEqual({
      name: "Workouts",
      parentId: null,
    });
    expect(CreatePlaylistFolderSchema.safeParse({ name: "   " }).success).toBe(false);
  });

  it("changes a folder’s name or where it sits, refusing a change of nothing", () => {
    expect(ChangePlaylistFolderSchema.safeParse({ parentId: null }).success).toBe(true);
    expect(ChangePlaylistFolderSchema.safeParse({ name: "Runs" }).success).toBe(true);
    expect(ChangePlaylistFolderSchema.safeParse({}).success).toBe(false);
  });
});
