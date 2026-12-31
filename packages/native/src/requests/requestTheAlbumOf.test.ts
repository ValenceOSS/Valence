import { Alert } from "react-native";
import { searchAskable } from "@ValenceClient/requests/fetchAskable";
import { askForMedia } from "@ValenceClient/requests/fetchMediaRequests";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { RequestFailed } from "@ValenceClient/query/RequestFailed";
import { requestTheAlbumOf } from "@ValenceNative/requests/requestTheAlbumOf";
import type { ChooseOne } from "@ValenceNative/requests/ChooseOne";

jest.mock("@ValenceClient/requests/fetchAskable");
jest.mock("@ValenceClient/requests/fetchMediaRequests");

const anAlbum = (id: string, title: string, status: "askable" | "library" | "requested") => ({
  kind: "album" as const,
  id,
  title,
  subtitle: "Mara Quill",
  year: 2024,
  overview: null,
  posterUrl: null,
  standing: { status, mediaId: null, requestId: null, requestState: null },
});

const SONG = { title: "Low Tide", artist: "Mara Quill", album: "Coastal", releaseId: null };

const alert = jest.spyOn(Alert, "alert");

beforeEach(() => {
  alert.mockReset().mockImplementation(jest.fn());
});

describe("requestTheAlbumOf", () => {
  it("requests the album the song is known to be on straight away, asking nothing more", async () => {
    const onRequested = jest.fn();

    jest
      .mocked(searchAskable)
      .mockResolvedValue([
        anAlbum("a0", "Coastal Lines", "askable"),
        anAlbum("a1", "Coastal", "askable"),
        { ...anAlbum("a3", "Coastal", "askable"), subtitle: "Somebody Else" },
      ]);
    jest.mocked(askForMedia).mockResolvedValue({ value: aMediaRequest(), refusal: null });

    const sheet = jest.fn<void, Parameters<ChooseOne>>();

    await requestTheAlbumOf(SONG, sheet, onRequested);
    await Promise.resolve();

    expect(searchAskable).toHaveBeenCalledWith("Mara Quill Coastal", "album");
    expect(sheet).not.toHaveBeenCalled();
    expect(askForMedia).toHaveBeenCalledWith({
      kind: "album",
      musicBrainzId: "a1",
      seasons: null,
      isPickedByHand: false,
    });
    expect(onRequested).toHaveBeenCalledTimes(1);
  });

  it("offers the artist’s albums the library does not have where none is the one named, and requests the one chosen", async () => {
    const onRequested = jest.fn();

    jest
      .mocked(searchAskable)
      .mockResolvedValue([
        anAlbum("a1", "Coastal Lines", "askable"),
        anAlbum("a2", "Held", "library"),
        { ...anAlbum("a3", "Coastal Quill", "askable"), subtitle: "Somebody Else" },
      ]);
    jest.mocked(askForMedia).mockResolvedValue({ value: aMediaRequest(), refusal: null });

    const sheet = jest.fn<void, Parameters<ChooseOne>>((_, told) => {
      told(0);
    });

    await requestTheAlbumOf(SONG, sheet, onRequested);
    await Promise.resolve();

    expect(sheet.mock.calls[0]?.[0].options).toEqual(["Coastal Lines · Mara Quill", "Cancel"]);
    expect(askForMedia).toHaveBeenCalledWith({
      kind: "album",
      musicBrainzId: "a1",
      seasons: null,
      isPickedByHand: false,
    });
    expect(onRequested).toHaveBeenCalledTimes(1);
  });

  it("says so when the catalogue has no album for it", async () => {
    jest.mocked(searchAskable).mockResolvedValue([]);

    await requestTheAlbumOf({ ...SONG, album: null }, jest.fn(), jest.fn());

    expect(searchAskable).toHaveBeenCalledWith("Mara Quill Low Tide", "album");
    expect(alert).toHaveBeenCalledWith("No album was found for it in the catalogue.");
  });

  it("says why it could not look, rather than that no album was found", async () => {
    jest
      .mocked(searchAskable)
      .mockRejectedValue(
        new RequestFailed(
          "/api/requests/catalogue/search",
          503,
          false,
          "Couldn’t reach MusicBrainz.",
        ),
      );

    await requestTheAlbumOf(SONG, jest.fn(), jest.fn());

    expect(alert).toHaveBeenCalledWith("Couldn’t reach MusicBrainz.");
  });
});
