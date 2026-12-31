import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { aSongOnScreen } from "@ValenceClient/testing/aSongOnScreen";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { OnScreenSong } from "@ValenceScreens/components/VideoPlayer/components/OnScreenSong/OnScreenSong";

vi.mock("@ValenceClient/music/useMyPlaylists", () => ({
  useMyPlaylists: () => ({ mine: [], changed: vi.fn() }),
}));

describe("OnScreenSong", () => {
  it("opens the album of a song in the music library", async () => {
    const onOpenAlbum = vi.fn();

    renderInAnAddress(<OnScreenSong song={aSongOnScreen()} onOpenAlbum={onOpenAlbum} />);
    await userEvent.click(await screen.findByRole("button", { name: /First Light/ }));

    expect(onOpenAlbum).toHaveBeenCalledWith(aSongOnScreen().track?.album.id);
    expect(screen.queryByRole("button", { name: "Add to playlist" })).not.toBeInTheDocument();
  });

  it("offers a playlist where it may", async () => {
    renderInAnAddress(<OnScreenSong song={aSongOnScreen()} onOpenAlbum={vi.fn()} hasMenu />);
    await userEvent.click(await screen.findByRole("button", { name: "Add to playlist" }));

    expect(await screen.findByRole("menuitem", { name: "New playlist" })).toBeInTheDocument();
  });

  it("only names a song the library does not have", async () => {
    renderInAnAddress(
      <OnScreenSong song={aSongOnScreen({ track: null })} onOpenAlbum={vi.fn()} hasMenu />,
    );

    expect(await screen.findByText("First Light")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
