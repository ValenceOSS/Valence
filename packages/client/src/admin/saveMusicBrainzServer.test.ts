import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveMusicBrainzServer } from "@ValenceClient/admin/saveMusicBrainzServer";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveMusicBrainzServer", () => {
  it("saves the server and whether musicbrainz.org is asked when it is down", async () => {
    fetchMock.mockResolvedValue(Response.json({}));

    await expect(
      saveMusicBrainzServer({ address: "http://192.168.1.20:5000", fallsBack: true }),
    ).resolves.toBeNull();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/settings");
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
      JSON.stringify({ musicBrainz: { address: "http://192.168.1.20:5000", fallsBack: true } }),
    );
  });

  it("passes on why the server would not keep it", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { error: "That MusicBrainz server answers lookups but not searches." },
        { status: 400 },
      ),
    );

    await expect(saveMusicBrainzServer({ address: "http://mb", fallsBack: true })).resolves.toEqual(
      {
        message: "That MusicBrainz server answers lookups but not searches.",
      },
    );
  });

  it("says the server could not be reached where the request failed", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));

    await expect(saveMusicBrainzServer({ address: "", fallsBack: false })).resolves.not.toBeNull();
  });
});
