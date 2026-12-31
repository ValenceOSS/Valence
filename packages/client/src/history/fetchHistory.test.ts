import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchHistory,
  fetchHistorySummary,
  forgetViewing,
  forgetHistory,
} from "@ValenceClient/history/fetchHistory";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<{ ok: boolean; status: number; json: () => Promise<JsonValue> }>;

const fetchMock = vi.fn<FetchLike>();

const ok = (body: JsonValue) => ({ ok: true, status: 200, json: () => Promise.resolve(body) });

const watched = {
  viewings: [
    {
      id: "viewing-1",
      mediaItemId: "9c858901-8a57-4791-81fe-4c455b099bc9",
      title: "Arrival",
      seriesTitle: null,
      seriesId: null,
      startedAt: "2026-08-10T20:00:00.000Z",
      lastWatchedAt: "2026-08-10T22:00:00.000Z",
      secondsWatched: 7_200,
      isFinished: true,
    },
  ],
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reading a history summed up", () => {
  it("answers with the summary the server sent", async () => {
    const summary = {
      watching: {
        secondsWatched: 7_200,
        filmsFinished: 1,
        episodesFinished: 0,
        showsWatched: 0,
      },
      music: { secondsListened: 600, plays: 3 },
      books: {
        booksFinished: 1,
        booksStarted: 0,
        audiobooksFinished: 0,
        secondsListened: 0,
      },
    };

    fetchMock.mockResolvedValue(ok(summary));

    await expect(fetchHistorySummary("week")).resolves.toEqual(summary);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/history/summary?range=week");
  });
});

describe("reading a history", () => {
  it("answers with what was watched", async () => {
    fetchMock.mockResolvedValue(ok(watched));

    await expect(fetchHistory()).resolves.toHaveLength(1);
  });

  it("asks for the page it was asked for", async () => {
    fetchMock.mockResolvedValue(ok(watched));

    await fetchHistory(60);

    expect(fetchMock.mock.calls[0]?.[0]).toContain("offset=60");
  });
});

describe("forgetting one viewing", () => {
  it("says it worked when the server says so", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: () => Promise.resolve(null) });

    await expect(forgetViewing("viewing-1")).resolves.toBe(true);
  });

  it("says it did not when there is no such viewing", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: () => Promise.resolve(null) });

    await expect(forgetViewing("viewing-1")).resolves.toBe(false);
  });

  it("says it did not rather than throwing when the network is gone", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(forgetViewing("viewing-1")).resolves.toBe(false);
  });
});

describe("forgetting the lot", () => {
  it("asks the server to forget it, and answers with how much was forgotten", async () => {
    fetchMock.mockResolvedValue(ok({ forgotten: 12 }));

    await expect(forgetHistory()).resolves.toBe(12);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/history");
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("DELETE");
  });
});
