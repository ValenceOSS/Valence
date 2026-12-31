import { beforeEach, describe, expect, it, vi } from "vitest";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { askForSong } from "@ValenceClient/requests/askForSong";
import type { Sent } from "@ValenceClient/requests/sendToRequests";
import type { MediaRequest, MediaRequestAsk } from "@ValenceContracts/schemas/MediaRequest";

const askForMedia = vi.hoisted(() =>
  vi.fn<(asked: MediaRequestAsk) => Promise<Sent<MediaRequest>>>(),
);

vi.mock("@ValenceClient/requests/fetchMediaRequests", () => ({ askForMedia }));

const JOGA = { title: "Jóga", artist: "Björk", album: "Homogenic", releaseId: null };

const HOMOGENIC = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

beforeEach(() => {
  askForMedia.mockReset();
});

describe("askForSong", () => {
  it("asks for a song by its name, and on its album where that is known", async () => {
    const request = aMediaRequest({ kind: "song" });

    askForMedia.mockResolvedValue({ value: request, refusal: null });

    expect(await askForSong(JOGA)).toEqual({ kind: "asked", request });
    await askForSong(JOGA, HOMOGENIC);

    expect(askForMedia.mock.calls).toEqual([
      [{ kind: "song", named: JOGA }],
      [{ kind: "song", named: JOGA, albumMusicBrainzId: HOMOGENIC }],
    ]);
  });

  it("says a song cannot be found on its own, so its album can be offered", async () => {
    askForMedia.mockResolvedValue({
      value: null,
      refusal: { message: "Not alone", code: "error.server.thatSongCannotBeFoundOnItsOwn" },
    });

    expect(await askForSong(JOGA)).toEqual({ kind: "notAlone" });
  });

  it("says why anything else was refused", async () => {
    askForMedia.mockResolvedValue({ value: null, refusal: { message: "No music library" } });

    expect(await askForSong(JOGA)).toEqual({ kind: "refused", message: "No music library" });
  });
});
