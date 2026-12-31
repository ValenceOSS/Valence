import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchRecentlyPlayed } from "@ValenceClient/music/fetchRecentlyPlayed";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

type Answer = { ok: boolean; status: number; json: () => Promise<JsonValue> };

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Answer>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchRecentlyPlayed", () => {
  it("reads what was played lately, naming every kind of mix this app can show", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ items: [{ kind: "liked" }] }),
    });

    expect(await fetchRecentlyPlayed()).toEqual([{ kind: "liked" }]);
    expect(fetchMock.mock.calls[0]?.[0]).toMatch(/^\/api\/music\/recently-played\?kinds=daily,/u);
  });
});
