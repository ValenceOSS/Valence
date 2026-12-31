import { act, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInAnAddress } from "@ValenceScreens/testing/renderHookInAnAddress";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { usePlaylistFolderEditing } from "@ValenceScreens/music/usePlaylistFolderEditing";

const MOVING = { id: "00000000-0000-4000-8000-0000000000f1", parentId: null, name: "Moving" };
const CARDIO = {
  id: "00000000-0000-4000-8000-0000000000f2",
  parentId: MOVING.id,
  name: "Cardio",
};
const GYM_ID = "00000000-0000-4000-8000-00000000d0d0";

const GYM = {
  id: GYM_ID,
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
 * Answers the hook's requests: two folders, the playlist filed in the inner one.
 */
const answering = () => {
  const answers = answerMusicRequests({
    "/api/playlists": { playlists: [GYM] },
    "/api/playlist-folders": {
      folders: [MOVING, CARDIO],
      filed: [{ playlistId: GYM_ID, folderId: CARDIO.id }],
    },
  });

  vi.stubGlobal("fetch", answers);

  return answers;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("usePlaylistFolderEditing", () => {
  it("offers every folder to move a playlist into, marking where it is, and taking it out", async () => {
    answering();

    const { result } = renderHookInAnAddress(() => usePlaylistFolderEditing());

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    const group = result.current.moveGroupFor(GYM_ID);

    expect(group.items.map((item) => item.label)).toEqual([
      "New folder",
      "Moving",
      "Cardio",
      "Remove from folder",
    ]);
    expect(group.items.find((item) => item.label === "Cardio")).toMatchObject({
      isCurrent: true,
      detail: "In Moving",
    });
  });

  it("starts a new playlist from a folder’s menu, and files it there once it is made", async () => {
    const answers = answering();

    const { result } = renderHookInAnAddress(() => usePlaylistFolderEditing());

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    act(() => {
      result.current.folderGroupsFor(MOVING)[0]?.items[0]?.onChoose();
    });

    expect(result.current.playlistDialog.isOpen).toBe(true);

    act(() => {
      result.current.playlistDialog.onSaved?.("00000000-0000-4000-8000-00000000d0d9");
    });

    await waitFor(() => {
      expect(answers).toHaveBeenCalledWith(
        "/api/playlists/00000000-0000-4000-8000-00000000d0d9/folder",
        expect.objectContaining({ body: `{"folderId":"${MOVING.id}"}` }),
      );
    });
  });

  it("makes a folder and files the playlist it was made for in it", async () => {
    const answers = answering();

    const { result } = renderHookInAnAddress(() => usePlaylistFolderEditing());

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    act(() => {
      result.current.moveGroupFor(GYM_ID).items[0]?.onChoose();
    });

    expect(result.current.dialog.isOpen).toBe(true);

    answers.mockImplementationOnce(() =>
      Promise.resolve(
        Response.json(
          { id: "00000000-0000-4000-8000-0000000000f3", parentId: null, name: "Runs" },
          {
            status: 201,
          },
        ),
      ),
    );

    await act(async () => {
      await result.current.dialog.onSave("Runs");
    });

    expect(answers).toHaveBeenCalledWith(
      `/api/playlists/${GYM_ID}/folder`,
      expect.objectContaining({ body: '{"folderId":"00000000-0000-4000-8000-0000000000f3"}' }),
    );
  });
});
