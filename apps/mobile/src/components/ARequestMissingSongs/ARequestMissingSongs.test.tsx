import { Alert } from "react-native";
import { fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { findMissingAlbums } from "@ValenceClient/requests/fetchAskable";
import { askForMedia } from "@ValenceClient/requests/fetchMediaRequests";
import { fetchProfilesOnOffer } from "@ValenceClient/requests/fetchProfiles";
import { ARequestMissingSongs } from "@ValenceMobile/components/ARequestMissingSongs/ARequestMissingSongs";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type { MissingAlbum } from "@ValenceContracts/schemas/MissingAlbums";

jest.mock("@ValenceClient/requests/fetchAskable");
jest.mock("@ValenceClient/requests/fetchMediaRequests");
jest.mock("@ValenceClient/requests/fetchProfiles");

const PLAYLIST_ID = "00000000-0000-4000-8000-00000000d0d0";

const anAlbum = (id: string, title: string, status: "askable" | "library"): CatalogueTitle => ({
  kind: "album",
  id,
  title,
  subtitle: "Mara Quill",
  year: 2024,
  overview: null,
  posterUrl: null,
  standing: {
    status,
    mediaId: status === "library" ? "m1" : null,
    requestId: null,
    requestState: null,
  },
});

const COASTAL = anAlbum("00000000-0000-4000-8000-00000000c0a5", "Coastal", "askable");
const INLAND = anAlbum("00000000-0000-4000-8000-0000000017a1", "Inland", "askable");
const LOSSLESS = "00000000-0000-4000-8000-0000000000a1";

const alerted = jest.fn();

const row = (
  title: string,
  found: CatalogueTitle | null,
  songCount = 1,
  isMatched = true,
): MissingAlbum => ({
  key: title,
  title,
  artist: "Mara Quill",
  coverUrl: null,
  songCount,
  isMatched,
  found,
});

const MATCHED = [
  row("Coastal", COASTAL, 2),
  row("Inland", INLAND),
  row("Kept", anAlbum("00000000-0000-4000-8000-00000000ce97", "Kept", "library")),
  row("Unknown", null),
];

beforeEach(() => {
  jest.clearAllMocks();
  installPlatform(aFakePlatform());
  jest.mocked(findMissingAlbums).mockResolvedValue({ isMatching: false, albums: MATCHED });
  jest.mocked(askForMedia).mockResolvedValue({
    value: aMediaRequest({ kind: "album", tmdbId: null }),
    refusal: { message: "" },
  });
  jest.mocked(fetchProfilesOnOffer).mockResolvedValue({ choices: [], forcedId: null });
  jest.spyOn(Alert, "alert").mockImplementation(alerted);
});

describe("ARequestMissingSongs", () => {
  it("lists each album the server found, switching on those that can be requested, and requests them", async () => {
    const onClose = jest.fn();
    const onRequested = jest.fn();
    const drawn = await render(
      <ARequestMissingSongs
        playlistId={PLAYLIST_ID}
        isOpen
        onClose={onClose}
        onRequested={onRequested}
      />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText("Mara Quill · 2 songs")).toBeTruthy();
    expect(drawn.getByText("Not found")).toBeTruthy();
    expect(drawn.getByRole("switch", { name: "Request Coastal", checked: true })).toBeTruthy();
    expect(drawn.queryByRole("switch", { name: "Request Kept" })).toBeNull();
    expect(findMissingAlbums).toHaveBeenCalledWith(PLAYLIST_ID);

    await userEvent.press(drawn.getByText("Request 2 albums"));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(jest.mocked(askForMedia).mock.calls.map(([asked]) => asked)).toEqual([
      { kind: "album", musicBrainzId: COASTAL.id },
      { kind: "album", musicBrainzId: INLAND.id },
    ]);
    expect(onRequested).toHaveBeenCalled();
    expect(alerted).toHaveBeenCalledWith("2 albums requested", expect.stringContaining("Search"));
  });

  it("will not request anything while the server is still looking", async () => {
    jest.mocked(findMissingAlbums).mockResolvedValue({
      isMatching: true,
      albums: [row("Coastal", COASTAL, 2), row("Inland", null, 1, false)],
    });

    const drawn = await render(
      <ARequestMissingSongs
        playlistId={PLAYLIST_ID}
        isOpen
        onClose={jest.fn()}
        onRequested={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(
      await drawn.findByText("Still looking for 1 album. You can close this and come back to it."),
    ).toBeTruthy();

    await userEvent.press(drawn.getByText("Request 1 album"));

    expect(askForMedia).not.toHaveBeenCalled();
  });

  it("leaves out an album switched off, and requests the rest at the server’s quality, never asking which", async () => {
    jest.mocked(fetchProfilesOnOffer).mockResolvedValue({
      choices: [
        { id: LOSSLESS, name: "Lossless", kind: "music" },
        { id: "00000000-0000-4000-8000-0000000000a2", name: "Small", kind: "music" },
      ],
      forcedId: null,
    });

    const drawn = await render(
      <ARequestMissingSongs
        playlistId={PLAYLIST_ID}
        isOpen
        onClose={jest.fn()}
        onRequested={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await fireEvent(
      await drawn.findByRole("switch", { name: "Request Inland" }),
      "valueChange",
      false,
    );
    expect(drawn.queryByText("Lossless")).toBeNull();
    await userEvent.press(drawn.getByText("Request 1 album"));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({ kind: "album", musicBrainzId: COASTAL.id });
    });
    expect(askForMedia).toHaveBeenCalledTimes(1);
  });

  it("offers the songs first where the server can fetch one on its own, and asks for each", async () => {
    const onClose = jest.fn();

    jest.mocked(askForMedia).mockResolvedValue({
      value: aMediaRequest({ kind: "song", tmdbId: null }),
      refusal: null,
    });

    const drawn = await render(
      <ARequestMissingSongs
        playlistId={PLAYLIST_ID}
        songs={[
          {
            key: "low",
            song: { title: "Low Tide", artist: "Mara Quill", album: "Coastal", releaseId: null },
            coverUrl: null,
            albumKey: "Coastal",
          },
          {
            key: "high",
            song: { title: "High Water", artist: "Mara Quill", album: null, releaseId: null },
            coverUrl: null,
            albumKey: "High Water",
          },
        ]}
        maySongs
        isOpen
        onClose={onClose}
        onRequested={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText("Mara Quill · Coastal")).toBeTruthy();

    await fireEvent(
      drawn.getByRole("switch", { name: "Request High Water" }),
      "valueChange",
      false,
    );
    await userEvent.press(drawn.getByText("Request 1 song"));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(askForMedia).toHaveBeenCalledTimes(1);
    expect(jest.mocked(askForMedia).mock.calls[0]?.[0]).toMatchObject({
      kind: "song",
      named: { title: "Low Tide" },
    });
    expect(alerted).toHaveBeenCalledWith("1 song requested", expect.stringContaining("Search"));
  });

  it("turns to the albums when a song cannot be found on its own, and says how many", async () => {
    jest.mocked(askForMedia).mockResolvedValue({
      value: null,
      refusal: {
        message: "MusicBrainz can’t find that song on an album.",
        code: "error.server.thatSongCannotBeFoundOnItsOwn",
      },
    });

    const drawn = await render(
      <ARequestMissingSongs
        playlistId={PLAYLIST_ID}
        songs={[
          {
            key: "low",
            song: { title: "Low Tide", artist: "Mara Quill", album: "Coastal", releaseId: null },
            coverUrl: null,
            albumKey: "Coastal",
          },
        ]}
        maySongs
        isOpen
        onClose={jest.fn()}
        onRequested={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByText("Request 1 song"));

    expect(
      await drawn.findByText("1 song can’t be found on its own. Request its album instead."),
    ).toBeTruthy();
    expect(await drawn.findByRole("switch", { name: "Request Coastal" })).toBeTruthy();
  });

  it("says what was asked for, refused and not found, and switches on only the albums not found", async () => {
    const onClose = jest.fn();

    jest
      .mocked(askForMedia)
      .mockResolvedValueOnce({
        value: aMediaRequest({ kind: "song", tmdbId: null }),
        refusal: null,
      })
      .mockResolvedValueOnce({ value: null, refusal: { message: "No." } })
      .mockResolvedValueOnce({
        value: null,
        refusal: {
          message: "MusicBrainz can’t find that song on an album.",
          code: "error.server.thatSongCannotBeFoundOnItsOwn",
        },
      });

    const drawn = await render(
      <ARequestMissingSongs
        playlistId={PLAYLIST_ID}
        songs={[
          {
            key: "high",
            song: { title: "High Water", artist: "Mara Quill", album: "Inland", releaseId: null },
            coverUrl: null,
            albumKey: "Inland",
          },
          {
            key: "mid",
            song: { title: "Mid Stream", artist: "Mara Quill", album: "Inland", releaseId: null },
            coverUrl: null,
            albumKey: "Inland",
          },
          {
            key: "low",
            song: { title: "Low Tide", artist: "Mara Quill", album: "Coastal", releaseId: null },
            coverUrl: null,
            albumKey: "Coastal",
          },
        ]}
        maySongs
        isOpen
        onClose={onClose}
        onRequested={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByText("Request 3 songs"));

    await waitFor(() => {
      expect(alerted).toHaveBeenCalledWith(
        "1 song requested",
        "1 song couldn’t be requested\n\n1 song can’t be found on its own. Request its album instead.",
      );
    });
    expect(
      await drawn.findByRole("switch", { name: "Request Coastal", checked: true }),
    ).toBeTruthy();
    expect(drawn.getByRole("switch", { name: "Request Inland", checked: false })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("puts every choice back as it was once put away", async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <ARequestMissingSongs
        playlistId={PLAYLIST_ID}
        songs={[
          {
            key: "low",
            song: { title: "Low Tide", artist: "Mara Quill", album: "Coastal", releaseId: null },
            coverUrl: null,
            albumKey: "Coastal",
          },
        ]}
        maySongs
        isOpen
        onClose={onClose}
        onRequested={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await fireEvent(drawn.getByRole("switch", { name: "Request Low Tide" }), "valueChange", false);
    await userEvent.press(drawn.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalled();
    expect(drawn.getByRole("switch", { name: "Request Low Tide", checked: true })).toBeTruthy();
  });
});
