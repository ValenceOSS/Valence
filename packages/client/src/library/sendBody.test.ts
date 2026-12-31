import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendBody } from "@ValenceClient/library/sendBody";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendBody", () => {
  it("sends the body as raw bytes, with the method and signal it was given", async () => {
    const body = new Blob(["a piece"]);
    const stop = new AbortController();

    await sendBody("/api/upload", { method: "PUT", body, signal: stop.signal });

    expect(fetchMock).toHaveBeenCalledWith("/api/upload", {
      method: "PUT",
      headers: { "content-type": "application/octet-stream" },
      body,
      signal: stop.signal,
    });
  });

  it("says the whole body has gone once the server has answered", async () => {
    const onSent = vi.fn<(bytes: number) => void>();

    await sendBody("/api/upload", { method: "POST", body: new Blob(["a film"]) }, onSent);

    expect(onSent).toHaveBeenCalledWith(6);
  });

  it("hands back what the server answered", async () => {
    fetchMock.mockResolvedValue(new Response('{"bytes":6}', { status: 201 }));

    const answered = await sendBody("/api/upload", { method: "POST", body: new Blob(["a film"]) });

    expect(answered.status).toBe(201);
    await expect(answered.json()).resolves.toEqual({ bytes: 6 });
  });
});
