import { Alert } from "react-native";
import { askForSong } from "@ValenceClient/requests/askForSong";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { requestSongAlone } from "@ValenceNative/requests/requestSongAlone";

jest.mock("@ValenceClient/requests/askForSong");

const SONG = { title: "Low Tide", artist: "Mara Quill", album: "Coastal", releaseId: null };

const alert = jest.spyOn(Alert, "alert");

beforeEach(() => {
  alert.mockReset().mockImplementation(jest.fn());
  jest.mocked(askForSong).mockReset();
});

describe("requestSongAlone", () => {
  it("asks for the song on the album given, and says it was requested", async () => {
    const onRequested = jest.fn();

    jest.mocked(askForSong).mockResolvedValue({ kind: "asked", request: aMediaRequest() });

    await requestSongAlone(SONG, "album-id", onRequested);

    expect(askForSong).toHaveBeenCalledWith(SONG, "album-id");
    expect(onRequested).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0]?.[0]).toBe("Low Tide requested");
  });

  it("says why it was refused", async () => {
    jest.mocked(askForSong).mockResolvedValue({ kind: "refused", message: "Not now." });

    await requestSongAlone(SONG, undefined, jest.fn());

    expect(alert).toHaveBeenCalledWith("Not now.");
  });

  it("says it cannot be found on its own, offering its album only where it may", async () => {
    const onAlbum = jest.fn();

    jest.mocked(askForSong).mockResolvedValue({ kind: "notAlone" });

    await requestSongAlone(SONG, "album-id", jest.fn());

    expect(alert.mock.calls[0]?.[2]).toBeUndefined();

    await requestSongAlone(SONG, undefined, jest.fn(), onAlbum);
    alert.mock.calls[1]?.[2]?.[0]?.onPress?.();

    expect(onAlbum).toHaveBeenCalledTimes(1);
  });
});
