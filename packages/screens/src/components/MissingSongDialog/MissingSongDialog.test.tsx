import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { MissingSongDialog } from "@ValenceScreens/components/MissingSongDialog/MissingSongDialog";

const go = vi.hoisted(() => vi.fn());
const maySongs = vi.hoisted(() => ({ is: false }));
const askForSong = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/requests/useMayRequestSongs", () => ({
  useMayRequestSongs: () => maySongs.is,
}));

vi.mock("@ValenceClient/requests/askForSong", () => ({ askForSong }));

vi.mock("@ValenceScreens/navigation/usePlace", () => ({
  usePlace: () => ({ place: {}, go }),
}));

const COASTAL = {
  kind: "album" as const,
  id: "00000000-0000-4000-8000-00000000c0a5",
  title: "Coastal",
  subtitle: "Mara Quill",
  year: 2024,
  overview: null,
  posterUrl: null,
  standing: { status: "askable" as const, mediaId: null, requestId: null, requestState: null },
};

const SONG = { title: "Low Tide", artist: "Mara Quill", album: "Coastal", releaseId: null };

beforeEach(() => {
  go.mockReset();
  askForSong.mockReset();
  maySongs.is = false;
});

describe("MissingSongDialog", () => {
  it("looks for the album by its artist and name, and opens the page for asking for it straight away", async () => {
    const fetched = answerMusicRequests({
      "/api/requests/catalogue/search": [
        { ...COASTAL, id: "00000000-0000-4000-8000-00000000c0a6", subtitle: "Somebody Else" },
        { ...COASTAL, id: "00000000-0000-4000-8000-00000000c0a7", title: "Coastal Lines" },
        COASTAL,
      ],
    });
    const onClose = vi.fn();

    vi.stubGlobal("fetch", fetched);
    renderInAnAddress(<MissingSongDialog song={SONG} onClose={onClose} />);

    await waitFor(() => {
      expect(go).toHaveBeenCalledWith({ asking: `album:${COASTAL.id}` });
    });
    expect(go).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
    expect(fetched).toHaveBeenCalledWith(
      expect.stringContaining("query=Mara+Quill+Coastal&kind=album"),
      expect.anything(),
    );
  });

  it("offers the artist’s albums where none is the one the song names, and opens the one chosen", async () => {
    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/requests/catalogue/search": [
          COASTAL,
          { ...COASTAL, id: "00000000-0000-4000-8000-00000000c0a6", subtitle: "Somebody Else" },
        ],
      }),
    );
    const onClose = vi.fn();

    renderInAnAddress(
      <MissingSongDialog song={{ ...SONG, album: "Coastal Sessions" }} onClose={onClose} />,
    );

    expect(
      screen.getByText(
        "Low Tide by Mara Quill isn’t in your library. Choose the album it’s on to request it.",
      ),
    ).toBeInTheDocument();

    await userEvent.click(await screen.findByRole("button", { name: /Coastal/u }));

    expect(screen.queryByText("Somebody Else")).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledOnce();
    expect(go).toHaveBeenCalledWith({ asking: `album:${COASTAL.id}` });
  });

  it("looks by the song itself where the playlist does not say its album, and says when nothing is found", async () => {
    const fetched = answerMusicRequests({ "/api/requests/catalogue/search": [] });

    vi.stubGlobal("fetch", fetched);
    renderInAnAddress(<MissingSongDialog song={{ ...SONG, album: null }} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText("No album was found for it in the catalogue.")).toBeInTheDocument();
    });
    expect(fetched).toHaveBeenCalledWith(
      expect.stringContaining("query=Mara+Quill+Low+Tide&kind=album"),
      expect.anything(),
    );
  });

  it("says why it could not look, rather than that no album was found", async () => {
    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/requests/catalogue/search": {
          status: 503,
          body: {
            error: "Couldn’t reach MusicBrainz.",
            code: "error.sources.couldNotReachSource",
            values: { source: "MusicBrainz" },
          },
        },
      }),
    );
    renderInAnAddress(<MissingSongDialog song={SONG} onClose={vi.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t reach MusicBrainz. Try again in a moment.",
    );
    expect(
      screen.queryByText("No album was found for it in the catalogue."),
    ).not.toBeInTheDocument();
  });

  describe("where the server can fetch a song on its own", () => {
    beforeEach(() => {
      maySongs.is = true;
      vi.stubGlobal("fetch", answerMusicRequests({ "/api/requests/catalogue/search": [COASTAL] }));
    });

    it("offers the song first, and asks for it alone", async () => {
      const onClose = vi.fn();

      askForSong.mockResolvedValue({ kind: "asked", request: {} });
      renderInAnAddress(<MissingSongDialog song={SONG} onClose={onClose} />);

      expect(screen.getByRole("button", { name: "This song" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(
        screen.getByText("Requests just “Low Tide”, filed with the rest of Coastal."),
      ).toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Request this song" }));

      expect(askForSong).toHaveBeenCalledWith(SONG, undefined);
      await waitFor(() => {
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    it("turns to its album when the song cannot be found on its own, and says so", async () => {
      askForSong.mockResolvedValue({ kind: "notAlone" });
      renderInAnAddress(<MissingSongDialog song={SONG} onClose={vi.fn()} />);

      await userEvent.click(screen.getByRole("button", { name: "Request this song" }));

      expect(await screen.findByRole("button", { name: "Whole album" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByText(/MusicBrainz can’t find that song on an album/u)).toBeInTheDocument();
      expect(await screen.findByRole("button", { name: /Coastal/u })).toBeInTheDocument();
    });

    it("says why the song was refused, and stays open", async () => {
      const onClose = vi.fn();

      askForSong.mockResolvedValue({ kind: "refused", message: "You’ve asked for enough." });
      renderInAnAddress(<MissingSongDialog song={SONG} onClose={onClose} />);

      await userEvent.click(screen.getByRole("button", { name: "Request this song" }));

      expect(await screen.findByRole("alert")).toHaveTextContent("You’ve asked for enough.");
      expect(onClose).not.toHaveBeenCalled();
    });

    it("offers only the song on its album, naming that album", async () => {
      askForSong.mockResolvedValue({ kind: "asked", request: {} });
      renderInAnAddress(
        <MissingSongDialog song={SONG} albumMusicBrainzId={COASTAL.id} onClose={vi.fn()} />,
      );

      expect(screen.queryByRole("button", { name: "Whole album" })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Request this song" }));

      expect(askForSong).toHaveBeenCalledWith(SONG, COASTAL.id);
    });
  });
});
