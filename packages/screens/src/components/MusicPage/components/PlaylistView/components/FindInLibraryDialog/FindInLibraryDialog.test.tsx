import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { FindInLibraryDialog } from "@ValenceScreens/components/MusicPage/components/PlaylistView/components/FindInLibraryDialog/FindInLibraryDialog";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FindInLibraryDialog", () => {
  it("searches the library for the song by its artist and title, and links the track picked", async () => {
    const track = aTrack(1);
    const requests = answerMusicRequests({
      "/api/music/search": { tracks: [track], albums: [], artists: [], playlists: [] },
    });
    const onPick = vi.fn();

    vi.stubGlobal("fetch", requests);
    renderInAnAddress(
      <FindInLibraryDialog
        song={{ title: "Tattoo", artist: "Loreen" }}
        onClose={vi.fn()}
        onPick={onPick}
      />,
    );

    expect(screen.getByRole("searchbox")).toHaveValue("Loreen Tattoo");

    await userEvent.click(await screen.findByRole("button", { name: `Link to ${track.title}` }));

    expect(onPick).toHaveBeenCalledWith(track);
  });
});
