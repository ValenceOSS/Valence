import { describe, expect, it, vi } from "vitest";
import { createRadioRelay } from "@ValenceServer/radio/createRadioRelay";

const SIGNAL = new AbortController().signal;

const answering = (response: Response | null) =>
  vi.fn<typeof fetch>(() =>
    response === null ? Promise.reject(new Error("down")) : Promise.resolve(response),
  );

describe("createRadioRelay", () => {
  it("relays a station’s sound, asking for its titles, and keeps the last one it sends", async () => {
    const said = new TextEncoder().encode("StreamTitle='Artist - Song';");
    const blocks = Math.ceil(said.length / 16);
    const body = new Uint8Array([
      1,
      2,
      blocks,
      ...said,
      ...new Uint8Array(blocks * 16 - said.length),
      3,
      4,
    ]);
    const fetcher = answering(
      new Response(body, { headers: { "content-type": "audio/aac", "icy-metaint": "2" } }),
    );
    const relay = createRadioRelay({ fetcher, userAgent: "Valence/test" });

    const relayed = await relay.open("https://example.test/live", SIGNAL);

    expect(relayed?.headers.get("content-type")).toBe("audio/aac");
    expect([...new Uint8Array((await relayed?.arrayBuffer()) ?? new ArrayBuffer(0))]).toEqual([
      1, 2, 3, 4,
    ]);
    expect(relay.nowPlaying("https://example.test/live")).toBe("Artist - Song");
    expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).get("icy-metadata")).toBe("1");
  });

  it("relays a station that sends no titles as it is", async () => {
    const relay = createRadioRelay({
      fetcher: answering(new Response(new Uint8Array([7, 8]))),
      userAgent: "Valence/test",
    });

    const relayed = await relay.open("https://example.test/plain", SIGNAL);

    expect([...new Uint8Array((await relayed?.arrayBuffer()) ?? new ArrayBuffer(0))]).toEqual([
      7, 8,
    ]);
    expect(relay.nowPlaying("https://example.test/plain")).toBeNull();
  });

  it("relays nothing that failed, was refused or is a playlist or a page rather than sound", async () => {
    const open = (response: Response | null) =>
      createRadioRelay({ fetcher: answering(response), userAgent: "Valence/test" }).open(
        "https://example.test/x",
        SIGNAL,
      );

    await expect(open(null)).resolves.toBeNull();
    await expect(open(new Response("no", { status: 404 }))).resolves.toBeNull();
    await expect(
      open(new Response("#EXTM3U", { headers: { "content-type": "audio/x-mpegurl" } })),
    ).resolves.toBeNull();
    await expect(
      open(new Response("<html>", { headers: { "content-type": "text/html" } })),
    ).resolves.toBeNull();
  });
});
