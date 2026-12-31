import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import {
  addOwnStation,
  favouriteStation,
  fetchMyRadio,
  fetchRadioBrowse,
  fetchRadioNowPlaying,
  forgetStation,
  giveStationIconAddress,
  importStations,
  notePlayedStation,
  resetStationIcon,
  searchRadio,
  uploadStationIcon,
} from "@ValenceClient/radio/fetchRadio";
import type { RadioStation } from "@ValenceContracts/schemas/RadioStation";

const STATION: RadioStation = {
  key: "rb:1",
  name: "Jazz FM",
  streamUrl: "https://example.test/jazz",
  logoUrl: null,
  defaultLogoUrl: null,
  iconScope: null,
  country: null,
  tags: [],
  codec: null,
  bitrate: null,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchRadio", () => {
  it("reads the profile’s stations, the directory’s tags and countries, and what is on", async () => {
    aServerAnswering({ favourites: [STATION], recent: [], own: [] });

    await expect(fetchMyRadio()).resolves.toEqual({ favourites: [STATION], recent: [], own: [] });

    aServerAnswering({ tags: ["jazz"], countries: [] });

    await expect(fetchRadioBrowse()).resolves.toEqual({ tags: ["jazz"], countries: [] });

    const fetchMock = aServerAnswering({ title: "Artist - Song" });

    await expect(fetchRadioNowPlaying("https://example.test/jazz")).resolves.toBe("Artist - Song");
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/radio/now?url=https%3A%2F%2Fexample.test%2Fjazz",
    );
  });

  it("searches with only what was asked", async () => {
    const fetchMock = aServerAnswering({ stations: [STATION] });

    await expect(searchRadio({ query: "jazz", tag: "", order: "votes" })).resolves.toEqual([
      STATION,
    ]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/radio/stations?query=jazz&order=votes");
  });

  it("keeps a favourite, notes what was played and forgets a station", async () => {
    const fetchMock = aServerAnswering(null, 204);

    await expect(favouriteStation(STATION, true)).resolves.toBe(true);
    await notePlayedStation(STATION);
    await expect(forgetStation("rb:1")).resolves.toBe(true);

    expect(fetchMock.mock.calls.map((call) => [call[0], call[1]?.method])).toEqual([
      ["/api/radio/favourites", "PUT"],
      ["/api/radio/played", "POST"],
      ["/api/radio/stations/rb%3A1", "DELETE"],
    ]);
  });

  it("adds a station of somebody’s own, and imports a playlist of them", async () => {
    aServerAnswering({ ...STATION, isOwn: true });

    await expect(
      addOwnStation({ name: "Jazz FM", streamUrl: "https://example.test/jazz" }),
    ).resolves.toEqual({ ...STATION, isOwn: true });

    aServerAnswering({ stations: [STATION, STATION] });

    await expect(importStations("#EXTM3U")).resolves.toBe(2);
  });

  it("says nothing was done where the server refused or answered strangely", async () => {
    aServerAnswering(null, 500);

    await expect(favouriteStation(STATION, true)).resolves.toBe(false);
    await expect(
      addOwnStation({ name: "x", streamUrl: "https://example.test/x" }),
    ).resolves.toBeNull();
    await expect(importStations("x")).resolves.toBeNull();

    aServerAnswering({ not: "a station" });

    await expect(
      addOwnStation({ name: "x", streamUrl: "https://example.test/x" }),
    ).resolves.toBeNull();
    await expect(importStations("x")).resolves.toBeNull();
  });

  it("changes a station’s icon for this profile or everyone, and puts it back", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(giveStationIconAddress("rb:1", "https://x.test/a.png", "mine")).resolves.toBe(
      true,
    );
    await expect(
      uploadStationIcon("rb:1", new Blob(["x"], { type: "image/png" }), null, "everyone"),
    ).resolves.toBeNull();
    await expect(resetStationIcon("rb:1", "everyone")).resolves.toBe(true);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/radio/stations/rb%3A1/icon-address",
      expect.objectContaining({ method: "PUT" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/radio/stations/rb%3A1/icon?scope=everyone",
      expect.objectContaining({ method: "PUT" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/radio/stations/rb%3A1/icon?scope=everyone",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
