import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { ArtistsView } from "./ArtistsView";

const ARTIST = {
  id: "00000000-0000-4000-8000-00000000a7a7",
  libraryId: "00000000-0000-4000-8000-00000000f1f1",
  name: "Sleep Token",
  hasImage: false,
  imageAlbumId: null,
  albumCount: 1,
  trackCount: 10,
  isFavourite: false,
};

describe("ArtistsView", () => {
  it("shows every artist as a grid", async () => {
    vi.stubGlobal("fetch", answerMusicRequests({ "/api/music/artists": { artists: [ARTIST] } }));

    renderInAnAddress(<ArtistsView />);

    expect(await screen.findByRole("region", { name: "Artists" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sleep TokenSleep TokenArtist" }),
    ).toBeInTheDocument();
  });

  it("puts the artists A to Z, or those whose music was added latest first", async () => {
    const requests = answerMusicRequests({ "/api/music/artists": { artists: [ARTIST] } });

    vi.stubGlobal("fetch", requests);

    renderInAnAddress(<ArtistsView />);

    const sort = await screen.findByRole("button", { name: "Sort artists by" });

    expect(sort).toHaveTextContent("A–Z");

    await userEvent.click(sort);
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Recently added" }));

    await vi.waitFor(() => {
      expect(
        requests.mock.calls.some(
          ([url]) => typeof url === "string" && url.includes("/api/music/artists?order=recent"),
        ),
      ).toBe(true);
    });
  });

  it("says how to follow somebody where nobody is followed", async () => {
    vi.stubGlobal("fetch", answerMusicRequests({ "/api/music/artists": { artists: [] } }));

    renderInAnAddress(<ArtistsView />);

    await userEvent.click(await screen.findByRole("button", { name: "Which artists to show" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Following" }));

    expect(await screen.findByText("Not following any artists yet")).toBeInTheDocument();
  });

  it("says it could not read them, rather than that there are none, when the server fails", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(null, { status: 403 })));

    renderInAnAddress(<ArtistsView />);

    expect(await screen.findByText(/Couldn’t load your artists/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Which artists to show" })).toBeInTheDocument();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(ArtistsView.displayName).toBe("ArtistsView");
  });
});
