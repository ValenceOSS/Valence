import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { aListening } from "@ValenceClient/testing/aListening";
import { useStockedKinds } from "@ValenceClient/library/useStockedKinds";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import { aFakeSocket } from "@ValenceClient/testing/aFakeSocket";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { useListeningRows } from "@ValenceScreens/library/useListeningRows";

vi.mock("@ValenceClient/library/useStockedKinds", () => ({ useStockedKinds: vi.fn() }));
vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: vi.fn(() => false) }));
vi.mock("@ValenceClient/realtime/getRealtimeClient", () => ({
  getRealtimeClient: () => aFakeSocket().client,
}));

const ALBUM = {
  id: "00000000-0000-4000-8000-000000000001",
  libraryId: "00000000-0000-4000-8000-000000000002",
  title: "Album",
  artist: { id: "00000000-0000-4000-8000-000000000003", name: "Artist" },
  year: 2023,
  genres: [],
  hasArtwork: true,
  isCompilation: false,
  trackCount: 1,
  durationSeconds: 60,
  sizeBytes: 1,
  isExplicit: false,
  addedAt: "2026-09-23T00:00:00.000Z",
};

const MIX = {
  id: "daily-1",
  kind: "daily",
  title: "Daily Mix 1",
  detail: "x",
  trackCount: 1,
  coverAlbumIds: [],
  faces: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.mocked(useServerHas).mockReturnValue(false);
});

describe("useListeningRows", () => {
  it("shows each row that has something in it, and the radio with music", async () => {
    vi.mocked(useStockedKinds).mockReturnValue({
      films: false,
      shows: false,
      books: false,
      music: true,
      audiobooks: true,
    });
    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/listening": { listenings: [JsonValueSchema.parse(aListening())] },
        "/api/music/mixes": { mixes: [MIX] },
        "/api/music/albums": { albums: [ALBUM] },
        "/api/music/recently-played": { items: [{ kind: "liked" }] },
      }),
    );

    const { result } = renderHookInACache(() => useListeningRows());

    await waitFor(() => {
      expect(result.current).toEqual([
        "audiobooks",
        "nextInSeries",
        "madeForYou",
        "played",
        "newMusic",
        "radio",
      ]);
    });
  });

  it("shows no rows where there is neither music nor audiobooks", () => {
    vi.mocked(useStockedKinds).mockReturnValue(null);
    vi.stubGlobal("fetch", answerMusicRequests());

    const { result } = renderHookInACache(() => useListeningRows());

    expect(result.current).toEqual([]);
  });

  it("shows the radio with a music library that has nothing played or new yet", () => {
    vi.mocked(useStockedKinds).mockReturnValue({
      films: true,
      shows: false,
      books: false,
      music: true,
      audiobooks: false,
    });
    vi.stubGlobal("fetch", answerMusicRequests());

    const { result } = renderHookInACache(() => useListeningRows());

    expect(result.current).toEqual(["radio"]);
  });

  it("leaves the radio out where there are audiobooks but no music", async () => {
    vi.mocked(useStockedKinds).mockReturnValue({
      films: true,
      shows: true,
      books: false,
      music: false,
      audiobooks: true,
    });
    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/listening": { listenings: [JsonValueSchema.parse(aListening())] },
      }),
    );

    const { result } = renderHookInACache(() => useListeningRows());

    await waitFor(() => {
      expect(result.current).toEqual(["audiobooks", "nextInSeries"]);
    });
  });

  it("leaves off a section the profile keeps off its home page", async () => {
    vi.mocked(useServerHas).mockReturnValue(true);
    vi.mocked(useStockedKinds).mockReturnValue({
      films: false,
      shows: false,
      books: false,
      music: true,
      audiobooks: true,
    });
    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/home-preferences": {
          leftOutLibraryIds: [],
          leftOutGenres: [],
          leftOutSections: ["music"],
        },
        "/api/listening": { listenings: [JsonValueSchema.parse(aListening())] },
        "/api/music/mixes": { mixes: [MIX] },
        "/api/music/albums": { albums: [ALBUM] },
      }),
    );

    const { result } = renderHookInACache(() => useListeningRows());

    expect(result.current).toEqual([]);

    await waitFor(() => {
      expect(result.current).toEqual(["audiobooks", "nextInSeries"]);
    });
  });

  it("shows every section where what is left off cannot be read", async () => {
    vi.mocked(useServerHas).mockReturnValue(true);
    vi.mocked(useStockedKinds).mockReturnValue({
      films: false,
      shows: false,
      books: false,
      music: true,
      audiobooks: false,
    });
    vi.stubGlobal(
      "fetch",
      answerMusicRequests({ "/api/home-preferences": { status: 500, body: {} } }),
    );

    const { result } = renderHookInACache(() => useListeningRows());

    await waitFor(() => {
      expect(result.current).toEqual(["radio"]);
    });
  });
});
