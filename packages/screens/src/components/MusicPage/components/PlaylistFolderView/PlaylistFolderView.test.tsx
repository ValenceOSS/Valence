import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { PlaylistFolderView } from "./PlaylistFolderView";

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({
  theMusicPlayer: () => aFakeMusicPlayer().player,
}));

const MOVING = { id: "00000000-0000-4000-8000-0000000000f1", parentId: null, name: "Moving" };
const CARDIO = {
  id: "00000000-0000-4000-8000-0000000000f2",
  parentId: MOVING.id,
  name: "Cardio",
};

const GYM = {
  id: "00000000-0000-4000-8000-00000000d0d0",
  name: "Gym",
  description: null,
  isShared: false,
  isOrdered: false,
  isMine: true,
  owner: null,
  entryCount: 3,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 600,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  updatedAt: "",
};

/**
 * Answers the folder's requests: one folder inside another, and a playlist filed in the outer one.
 */
const answering = () => {
  const answers = answerMusicRequests({
    "/api/playlists": { playlists: [GYM] },
    "/api/playlist-folders": {
      folders: [MOVING, CARDIO],
      filed: [{ playlistId: GYM.id, folderId: MOVING.id }],
    },
  });

  vi.stubGlobal("fetch", answers);

  return answers;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PlaylistFolderView", () => {
  it("shows the folders and playlists inside a folder", async () => {
    answering();

    renderInAnAddress(<PlaylistFolderView folderId={MOVING.id} />);

    expect(await screen.findByRole("heading", { name: "Moving" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "CardioCardio0 playlists" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "GymGym3 items" })).toBeInTheDocument();
  });

  it("shows the way back up, and says when a folder holds nothing", async () => {
    answering();

    renderInAnAddress(<PlaylistFolderView folderId={CARDIO.id} />);

    expect(
      await screen.findByText(
        "Nothing in this folder yet. Move a playlist here from its menu, or drag one onto the folder in the sidebar.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Playlists" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Moving" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "New" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /New playlist/ }));

    expect(await screen.findByRole("dialog", { name: "New playlist" })).toBeInTheDocument();
  });

  it("removes the folder, keeping what it held", async () => {
    const answers = answering();

    renderInAnAddress(<PlaylistFolderView folderId={CARDIO.id} />);

    await userEvent.click(await screen.findByRole("button", { name: "More for Cardio" }));
    expect(screen.queryByRole("menuitem", { name: /New playlist/ })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole("menuitem", { name: /Remove folder/ }));

    await vi.waitFor(() => {
      expect(answers).toHaveBeenCalledWith(
        `/api/playlist-folders/${CARDIO.id}`,
        expect.objectContaining({ method: "DELETE" }),
      );
    });
  });

  it("says there is no such folder", async () => {
    answering();

    renderInAnAddress(<PlaylistFolderView folderId="00000000-0000-4000-8000-0000000000ff" />);

    expect(await screen.findByText("There’s no such folder.")).toBeInTheDocument();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(PlaylistFolderView.displayName).toBe("PlaylistFolderView");
  });
});
