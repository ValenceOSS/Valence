import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { readFromServer } from "@ValenceClient/query/readFromServer";
import { RequestFailed } from "@ValenceClient/query/RequestFailed";
import { artworkAddresses } from "@ValenceClient/library/artworkAddresses";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

const Schema = z.object({ profiles: z.array(z.string()) });

const said = (body: JsonValue, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readFromServer", () => {
  it("notes where the pictures of anything in the answer are served by name", async () => {
    fetchMock.mockResolvedValue(
      said({ rows: [{ items: [{ id: "deep", artwork: { poster: "/api/artwork/p" } }] }] }),
    );

    await readFromServer("/api/because-you-watched", z.object({ rows: z.array(z.object({})) }));

    expect(artworkAddresses.of("deep", "poster", 0)).toBe("/api/artwork/p");
  });

  it("notes nothing from an answer that is not the shape it was promised", async () => {
    fetchMock.mockResolvedValue(said({ id: "malformed", artwork: { poster: "/api/artwork/x" } }));

    await expect(readFromServer("/api/profiles", Schema)).rejects.toThrow();

    expect(artworkAddresses.of("malformed", "poster", 0)).toBeUndefined();
  });

  it("hands the request what stops it, so leaving a page stops what it asked for", async () => {
    const leaving = new AbortController();

    fetchMock.mockImplementation((_input, init) =>
      init?.signal?.aborted === true
        ? Promise.reject(new DOMException("left", "AbortError"))
        : Promise.resolve(said({ profiles: [] })),
    );
    leaving.abort();

    await expect(readFromServer("/api/profiles", Schema, {}, leaving.signal)).rejects.toThrow(
      "left",
    );
    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(leaving.signal);
  });

  it("answers with what the server said, parsed", async () => {
    fetchMock.mockResolvedValue(said({ profiles: ["Marques"] }));

    await expect(readFromServer("/api/profiles", Schema)).resolves.toEqual({
      profiles: ["Marques"],
    });
  });

  it("asks for json, so a server that can answer either way answers this way", async () => {
    fetchMock.mockResolvedValue(said({ profiles: [] }));

    await readFromServer("/api/profiles", Schema);

    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get("accept")).toBe(
      "application/json",
    );
  });

  it("lets an empty answer mean the server said there is nothing", async () => {
    fetchMock.mockResolvedValue(said({ profiles: [] }));

    await expect(readFromServer("/api/profiles", Schema)).resolves.toEqual({ profiles: [] });
  });

  it("throws a refusal carrying the status, rather than answering with nothing", async () => {
    fetchMock.mockResolvedValue(said({}, 401));

    await expect(readFromServer("/api/profiles", Schema)).rejects.toThrow(RequestFailed);
    await expect(readFromServer("/api/profiles", Schema)).rejects.toMatchObject({
      status: 401,
      path: "/api/profiles",
    });
  });

  it("carries the server’s own words, and tells a refusal from a server too old to know the address", async () => {
    fetchMock.mockResolvedValueOnce(said({ error: "That profile is not yours." }, 403));

    await expect(readFromServer("/api/profiles", Schema)).rejects.toMatchObject({
      said: "That profile is not yours.",
      isUnknownToServer: false,
    });

    fetchMock.mockResolvedValueOnce(new Response("404 Not Found", { status: 404 }));

    await expect(readFromServer("/api/profiles", Schema)).rejects.toMatchObject({
      isUnknownToServer: true,
    });
  });

  it("says which address was refused, since one screen reads several", async () => {
    fetchMock.mockResolvedValue(said({}, 500));

    await expect(readFromServer("/api/admin/roles", Schema)).rejects.toThrow(/api\/admin\/roles/);
  });

  it("lets a server that cannot be reached through, rather than dressing it as an answer", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(readFromServer("/api/profiles", Schema)).rejects.toThrow(TypeError);
  });

  it("refuses a body that is not the shape it was promised", async () => {
    fetchMock.mockResolvedValue(said({ profiles: "not a list" }));

    await expect(readFromServer("/api/profiles", Schema)).rejects.toThrow();
  });
});
