import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { readFromServerOrAbsent } from "@ValenceClient/query/readFromServerOrAbsent";

const fetchMock = vi.fn<() => Promise<Response>>();

const Schema = z.object({ title: z.string() });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readFromServerOrAbsent", () => {
  it("answers nothing where the server says there is no such thing", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "No such title." }, { status: 404 }));

    await expect(readFromServerOrAbsent("/api/media/gone", Schema)).resolves.toBeNull();
  });

  it("throws where the server is too old to have the address, rather than saying the title is gone", async () => {
    fetchMock.mockResolvedValue(new Response("404 Not Found", { status: 404 }));

    await expect(readFromServerOrAbsent("/api/media/one", Schema)).rejects.toMatchObject({
      isUnknownToServer: true,
    });
  });

  it("throws any other refusal", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "Not yours." }, { status: 403 }));

    await expect(readFromServerOrAbsent("/api/media/one", Schema)).rejects.toMatchObject({
      status: 403,
    });
  });
});
