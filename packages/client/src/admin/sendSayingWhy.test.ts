import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { sendSayingWhy } from "@ValenceClient/admin/sendSayingWhy";

const fetchMock = vi.fn<typeof fetch>();

const SCHEMA = z.object({ artistId: z.string() });

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("sendSayingWhy", () => {
  it("sends what is asked and answers with what came back", async () => {
    fetchMock.mockResolvedValue(Response.json({ artistId: "kept" }));

    await expect(sendSayingWhy("/api/thing", "PUT", SCHEMA, { chosen: 1 })).resolves.toEqual({
      artistId: "kept",
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/thing", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: '{"chosen":1}',
    });
  });

  it("says why it was refused, in the server’s words", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "There is no such artist.", code: null, values: {} }, { status: 404 }),
    );

    await expect(sendSayingWhy("/api/thing", "DELETE", SCHEMA)).resolves.toEqual({
      problem: "There is no such artist.",
    });
  });

  it("says it could not change it where the answer is not what was expected", async () => {
    fetchMock.mockResolvedValue(Response.json({ somethingElse: true }));

    await expect(sendSayingWhy("/api/thing", "DELETE", SCHEMA)).resolves.toEqual({
      problem: "Couldn’t save the change. Try again.",
    });
  });

  it("says the server could not be reached", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(sendSayingWhy("/api/thing", "DELETE", SCHEMA)).resolves.toEqual({
      problem: "Couldn’t reach the server.",
    });
  });
});
