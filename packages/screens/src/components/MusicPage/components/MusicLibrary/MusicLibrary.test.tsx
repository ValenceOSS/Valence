import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { MusicLibrary, isSameView } from "./MusicLibrary";

const held = vi.hoisted(() => ({ hasSmart: false, isKids: false }));

vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: () => held.hasSmart }));

vi.mock("@ValenceClient/profiles/useIsWatchingKids", () => ({
  useIsWatchingKids: () => held.isKids,
}));

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({
  theMusicPlayer: () => playing.player,
}));

let playing = aFakeMusicPlayer();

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

const FOLDER_ID = "00000000-0000-4000-8000-0000000000f1";

const GYM_ID = "00000000-0000-4000-8000-00000000d0d2";

const PLAYED_PLAYLIST_ID = "00000000-0000-4000-8000-00000000d0d1";

const ALBUM = {
  id: "00000000-0000-4000-8000-00000000a1b1",
  libraryId: "00000000-0000-4000-8000-00000000f1f1",
  title: "Even In Arcadia",
  artist: { id: "00000000-0000-4000-8000-00000000a7a7", name: "Sleep Token" },
  year: 2025,
  genres: [],
  hasArtwork: false,
  isCompilation: false,
  trackCount: 10,
  durationSeconds: 3000,
  addedAt: "",
};

const ARTIST = {
  id: "00000000-0000-4000-8000-00000000a7a7",
  libraryId: "00000000-0000-4000-8000-00000000f1f1",
  name: "Sleep Token",
  hasImage: false,
  imageAlbumId: null,
  albumCount: 1,
  trackCount: 10,
  isFavourite: true,
};

beforeEach(() => {
  held.isKids = false;
  window.localStorage.clear();
  playing = aFakeMusicPlayer();
  vi.stubGlobal(
    "fetch",
    answerMusicRequests({
      "/api/playlists": { playlists: [PLAYLIST] },
      "/api/music/artists?favourites=true": { artists: [ARTIST] },
      "/api/music/recently-played": {
        items: [
          { kind: "album", album: ALBUM },
          { kind: "playlist", playlist: { ...PLAYLIST, id: PLAYED_PLAYLIST_ID, name: "Gym" } },
        ],
      },
    }),
  );
});

describe("MusicLibrary", () => {
  it("lists liked songs, playlists, followed artists, and where music was played from lately", async () => {
    renderInAnAddress(<MusicLibrary />);

    expect(await screen.findByRole("button", { name: /Sunday morning/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Liked Songs/ })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Artist$/ })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Even In Arcadia/ })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "GymGymPlaylist" })).toBeInTheDocument();
  });

  it("opens what can be done to an entry where it is right-clicked", async () => {
    renderInAnAddress(<MusicLibrary />);

    fireEvent.contextMenu(
      await screen.findByRole("button", { name: "Sunday morningSunday morningPlaylist · Dan" }),
    );

    expect(await screen.findByRole("menuitem", { name: "Play" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Add to queue" })).toBeInTheDocument();
  });

  it("marks the album that is playing", async () => {
    const song = aTrack(1);

    playing = aFakeMusicPlayer({ current: song, isPlaying: true });

    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/music/recently-played": {
          items: [
            {
              kind: "album",
              album: {
                id: song.album.id,
                libraryId: song.libraryId,
                title: song.album.title,
                artist: { id: "00000000-0000-4000-8000-00000000a7a7", name: "Sleep Token" },
                year: 2025,
                genres: [],
                hasArtwork: false,
                isCompilation: false,
                trackCount: 1,
                durationSeconds: 200,
                sizeBytes: 0,
                isExplicit: false,
                addedAt: "2026-09-18T00:00:00.000Z",
              },
            },
          ],
        },
        "/api/music/artists": { artists: [] },
      }),
    );

    renderInAnAddress(<MusicLibrary />);

    expect(await screen.findByRole("img", { name: "Playing" })).toBeInTheDocument();
  });

  it("narrows the list by name", async () => {
    renderInAnAddress(<MusicLibrary />);

    await screen.findByRole("button", { name: /Sunday morning/ });
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search your library" }),
      "arcadia",
      { delay: null },
    );

    expect(screen.queryByRole("button", { name: /Sunday morning/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Even In Arcadia/ })).toBeInTheDocument();
  });

  it("shows folders as a tree that opens, and files a playlist dropped on one", async () => {
    const folder = { id: FOLDER_ID, parentId: null, name: "Workouts" };
    const gym = { ...PLAYLIST, id: GYM_ID, name: "Gym" };
    const answers = answerMusicRequests({
      "/api/playlists": { playlists: [PLAYLIST, gym] },
      "/api/playlist-folders": {
        folders: [folder],
        filed: [{ playlistId: GYM_ID, folderId: FOLDER_ID }],
      },
      [`/api/playlists/${PLAYLIST.id}/folder`]: {},
    });

    vi.stubGlobal("fetch", answers);
    renderInAnAddress(<MusicLibrary />);

    expect(
      await screen.findByRole("button", { name: "WorkoutsWorkouts1 playlist" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Gym/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show what’s in Workouts" }));

    expect(await screen.findByRole("button", { name: "GymGymPlaylist · Dan" })).toBeInTheDocument();

    const dragged = new Map<string, string>();
    const dataTransfer = {
      types: ["application/x-valence-playlist"],
      setData: (kind: string, value: string) => {
        dragged.set(kind, value);
      },
      getData: (kind: string) => dragged.get(kind) ?? "",
      effectAllowed: "all",
      dropEffect: "none",
    };
    const sunday = screen
      .getByRole("button", { name: "Sunday morningSunday morningPlaylist · Dan" })
      .closest("li");
    const workouts = screen
      .getByRole("button", { name: "WorkoutsWorkouts1 playlist" })
      .closest("li");

    if (sunday === null || workouts === null) {
      throw new Error("The rows are not there to drag between.");
    }

    fireEvent.dragStart(sunday, { dataTransfer });
    fireEvent.dragOver(workouts, { dataTransfer });
    fireEvent.drop(workouts, { dataTransfer });

    await vi.waitFor(() => {
      expect(answers).toHaveBeenCalledWith(
        `/api/playlists/${PLAYLIST.id}/folder`,
        expect.objectContaining({ method: "PUT", body: `{"folderId":"${FOLDER_ID}"}` }),
      );
    });
  });

  it("opens every song, the podcasts and the radio", async () => {
    renderInAnAddress(<MusicLibrary />);

    await userEvent.click(screen.getByRole("button", { name: "Songs" }));

    expect(window.location.search).toContain("listen=songs");

    await userEvent.click(screen.getByRole("button", { name: "Podcasts" }));

    expect(window.location.search).toContain("listen=podcasts");

    await userEvent.click(screen.getByRole("button", { name: "Radio" }));

    expect(window.location.search).toContain("listen=radio");
  });

  it("offers neither podcasts nor radio to a child’s profile", () => {
    held.isKids = true;
    renderInAnAddress(<MusicLibrary />);

    expect(screen.queryByRole("button", { name: "Radio" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Podcasts" })).not.toBeInTheDocument();
  });

  it("opens a new playlist", async () => {
    renderInAnAddress(<MusicLibrary />);

    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "New playlist" }));

    expect(await screen.findByRole("dialog", { name: "New playlist" })).toBeInTheDocument();
  });

  it("opens the importer from the same menu", async () => {
    renderInAnAddress(<MusicLibrary />);

    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Import/ }));

    expect(await screen.findByRole("dialog", { name: /Import/ })).toBeInTheDocument();
  });

  it("offers a smart playlist beside one made by hand, where the server can make one", async () => {
    held.hasSmart = true;
    renderInAnAddress(<MusicLibrary />);

    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "New smart playlist" }));

    expect(await screen.findByRole("dialog", { name: "New smart playlist" })).toBeInTheDocument();
    held.hasSmart = false;
  });

  it("tells one page of the music section from another", () => {
    expect(isSameView({ kind: "liked" }, { kind: "liked" })).toBe(true);
    expect(isSameView({ kind: "album", id: "a" }, { kind: "album", id: "b" })).toBe(false);
    expect(isSameView({ kind: "album", id: "a" }, { kind: "artist", id: "a" })).toBe(false);
  });

  it("sets a display name so devtools can identify it", () => {
    expect(MusicLibrary.displayName).toBe("MusicLibrary");
  });
});
