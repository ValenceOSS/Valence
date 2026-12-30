import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { PlaylistsView } from "./PlaylistsView";

const held = vi.hoisted(() => ({ hasSmart: false }));

vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: () => held.hasSmart }));

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({
  theMusicPlayer: () => aFakeMusicPlayer().player,
}));

const FOLDER_ID = "00000000-0000-4000-8000-0000000000f1";

const GYM_ID = "00000000-0000-4000-8000-00000000d0d1";

const PLAYLIST = {
  id: "00000000-0000-4000-8000-00000000d0d0",
  name: "Sunday morning",
  description: null,
  isShared: false,
  isOrdered: false,
  isMine: true,
  owner: { profileId: "00000000-0000-4000-8000-000000000001", name: "Dan", colour: "#fff" },
  entryCount: 0,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 0,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  isSmart: false,
  rules: null,
  updatedAt: "",
};

describe("PlaylistsView", () => {
  it("shows liked songs at the front of your playlists", async () => {
    vi.stubGlobal("fetch", answerMusicRequests({ "/api/playlists": { playlists: [PLAYLIST] } }));

    renderInAnAddress(<PlaylistsView />);

    const yours = await screen.findByRole("region", { name: "Playlists" });

    expect(
      within(yours).getByRole("button", { name: "Liked SongsLiked SongsAll your liked songs" }),
    ).toBeInTheDocument();
    expect(
      within(yours).getByRole("button", { name: "Sunday morningSunday morning0 items" }),
    ).toBeInTheDocument();
  });

  it("shows folders before the playlists, keeping a filed playlist in its folder", async () => {
    const folder = { id: FOLDER_ID, parentId: null, name: "Workouts" };

    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/playlists": { playlists: [PLAYLIST, { ...PLAYLIST, id: GYM_ID, name: "Gym" }] },
        "/api/playlist-folders": {
          folders: [folder],
          filed: [{ playlistId: GYM_ID, folderId: FOLDER_ID }],
        },
      }),
    );

    renderInAnAddress(<PlaylistsView />);

    const yours = await screen.findByRole("region", { name: "Playlists" });

    expect(
      await within(yours).findByRole("button", { name: "WorkoutsWorkouts1 playlist" }),
    ).toBeInTheDocument();
    expect(within(yours).queryByRole("button", { name: /Gym/ })).not.toBeInTheDocument();
    expect(within(yours).getByText("1 playlist")).toBeInTheDocument();
  });

  it("narrows to the names that hold what is typed, playlists in folders too", async () => {
    const folder = { id: FOLDER_ID, parentId: null, name: "Workouts" };

    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/playlists": { playlists: [PLAYLIST, { ...PLAYLIST, id: GYM_ID, name: "Gym" }] },
        "/api/playlist-folders": {
          folders: [folder],
          filed: [{ playlistId: GYM_ID, folderId: FOLDER_ID }],
        },
      }),
    );

    renderInAnAddress(<PlaylistsView />);

    const yours = await screen.findByRole("region", { name: "Playlists" });

    await within(yours).findByRole("button", { name: "WorkoutsWorkouts1 playlist" });
    await userEvent.type(screen.getByRole("searchbox", { name: "Search playlists" }), "gym");

    expect(await within(yours).findByRole("button", { name: "GymGym0 items" })).toBeInTheDocument();
    expect(within(yours).queryByRole("button", { name: /Sunday morning/ })).not.toBeInTheDocument();
    expect(within(yours).queryByRole("button", { name: /Liked Songs/ })).not.toBeInTheDocument();
  });

  it("makes a new folder", async () => {
    const answers = answerMusicRequests({
      "/api/playlist-folders": { folders: [], filed: [] },
    });

    vi.stubGlobal("fetch", answers);

    renderInAnAddress(<PlaylistsView />);

    await userEvent.click(await screen.findByRole("button", { name: "New" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "New folder" }));
    await userEvent.type(await screen.findByLabelText("Name"), "Workouts");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await vi.waitFor(() => {
      expect(answers).toHaveBeenCalledWith(
        "/api/playlist-folders",
        expect.objectContaining({ method: "POST", body: '{"name":"Workouts","parentId":null}' }),
      );
    });
  });

  it("starts a new playlist", async () => {
    vi.stubGlobal("fetch", answerMusicRequests({}));

    renderInAnAddress(<PlaylistsView />);

    await userEvent.click(await screen.findByRole("button", { name: "New" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "New playlist" }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("starts a new smart playlist, where the server can make one", async () => {
    vi.stubGlobal("fetch", answerMusicRequests({}));

    const { unmount } = renderInAnAddress(<PlaylistsView />);

    await userEvent.click(await screen.findByRole("button", { name: "New" }));
    await screen.findByRole("menuitem", { name: "New playlist" });

    expect(screen.queryByRole("menuitem", { name: "New smart playlist" })).not.toBeInTheDocument();

    unmount();
    held.hasSmart = true;
    renderInAnAddress(<PlaylistsView />);

    await userEvent.click(await screen.findByRole("button", { name: "New" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "New smart playlist" }));

    expect(await screen.findByRole("dialog", { name: "New smart playlist" })).toBeInTheDocument();
    held.hasSmart = false;
  });

  it("sets a display name so devtools can identify it", () => {
    expect(PlaylistsView.displayName).toBe("PlaylistsView");
  });
});
