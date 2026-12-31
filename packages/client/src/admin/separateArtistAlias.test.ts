import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { separateArtistAlias } from "@ValenceClient/admin/separateArtistAlias";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

type Answer = { ok: boolean; status: number; json: () => Promise<JsonValue> };

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Answer>>();

const answerWith = (body: JsonValue, ok = true) => {
  fetchMock.mockResolvedValue({ ok, status: ok ? 200 : 404, json: () => Promise.resolve(body) });
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("separateArtistAlias", () => {
  it("separates the name, answering with the job reading the songs again", async () => {
    answerWith({ jobId: "job-1" });

    await expect(separateArtistAlias("kept", "O. Grey & Co")).resolves.toEqual({
      jobId: "job-1",
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/admin/music/artists/kept/aliases?name=O.+Grey+%26+Co",
    );
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("DELETE");
  });
});
