import { describe, expect, it, vi } from "vitest";
import { createPeerClient } from "@ValenceServer/linking/createPeerClient";

const IDENTITY = {
  name: "Anime",
  colour: "#3a8ee8",
  protocols: ["valence-link/1"],
  publicKey: { kty: "OKP", crv: "Ed25519", x: "AAAA" } as const,
  fingerprint: "abcd",
};

/**
 * A fetch that answers one thing, and records what it was asked.
 *
 * @param status - The status to answer with.
 * @param body - The body to answer with.
 * @returns The fetch.
 */
const answering = (status: number, body: object) =>
  vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body, { status })));

describe("createPeerClient", () => {
  it("asks a server who it is at its federation address", async () => {
    const fetcher = answering(200, IDENTITY);

    expect(await createPeerClient(fetcher).identityAt("https://anime.example")).toEqual({
      ...IDENTITY,
      pictureAt: null,
    });
    expect(fetcher).toHaveBeenCalledWith(
      "https://anime.example/api/federation/v1/server",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("believes nothing that is not what it should be", async () => {
    expect(
      await createPeerClient(answering(200, { name: "nope" })).identityAt("https://a.example"),
    ).toBeNull();
  });

  it("passes on the code of a refusal", async () => {
    const answered = await createPeerClient(
      answering(400, { error: "Used", code: "error.linking.thatInviteHasBeenUsed", values: {} }),
    ).pair("https://anime.example", {
      code: "x".repeat(20),
      server: {
        name: "Films",
        colour: "#3a8ee8",
        address: "https://films.example",
        publicKey: IDENTITY.publicKey,
      },
    });

    expect(answered).toEqual({ kind: "refused", code: "error.linking.thatInviteHasBeenUsed" });
  });

  it("says a server is unreachable rather than failing", async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.reject(new Error("ECONNREFUSED")));

    expect(await createPeerClient(fetcher).identityAt("https://anime.example")).toBeNull();
    expect(await createPeerClient(fetcher).tellUnlinked("https://anime.example", "t")).toBe(false);
  });

  it("gives up on a server that answers without end, rather than holding all of it", async () => {
    let pulled = 0;
    const endless = vi.fn<typeof fetch>(() =>
      Promise.resolve(
        new Response(
          new ReadableStream<Uint8Array>({
            pull: (controller) => {
              pulled += 1;
              controller.enqueue(new Uint8Array(1024 * 1024).fill(32));
            },
          }),
        ),
      ),
    );

    expect(
      await createPeerClient(
        endless,
        () => Promise.resolve(["192.168.1.20"]),
        1024 * 1024,
      ).identityAt("http://anime.lan"),
    ).toBeNull();
    expect(pulled).toBeLessThan(10);
  });

  it("signs the questions that need it", async () => {
    const fetcher = answering(200, {
      pairingId: "00000000-0000-4000-8000-000000000001",
      state: "linked",
    });

    await createPeerClient(fetcher).pairingState(
      "https://anime.example",
      "00000000-0000-4000-8000-000000000001",
      "a-token",
    );

    expect(fetcher.mock.calls[0]?.[0]).toBe(
      "https://anime.example/api/federation/v1/pair/00000000-0000-4000-8000-000000000001",
    );
    expect(fetcher.mock.calls[0]?.[1]?.headers).toMatchObject({ authorization: "Bearer a-token" });
  });

  it("reads what another server shares with this one, signed", async () => {
    const films = { id: "00000000-0000-4000-8000-000000000001", name: "Films", kind: "movies" };
    const fetcher = answering(200, { libraries: [films], allowsDownloads: true });

    expect(await createPeerClient(fetcher).libraries("https://anime.example", "a-token")).toEqual({
      kind: "answered",
      answer: { libraries: [films], allowsDownloads: true, takesRequests: false },
    });
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://anime.example/api/federation/v1/libraries");
    expect(fetcher.mock.calls[0]?.[1]?.headers).toMatchObject({ authorization: "Bearer a-token" });
  });

  it("reads another server’s record of this one’s people since a moment, or why it would not", async () => {
    const fetcher = answering(200, { entries: [] });
    const since = new Date("2026-10-02T12:00:00.000Z");

    expect(
      await createPeerClient(fetcher).activity("https://anime.example", "a-token", since),
    ).toEqual({ kind: "answered", answer: [] });
    expect(fetcher.mock.calls[0]?.[0]).toBe(
      "https://anime.example/api/federation/v1/activity?since=2026-10-02T12%3A00%3A00.000Z",
    );
    expect(
      await createPeerClient(
        answering(403, { error: "No.", code: "error.linking.x", values: {} }),
      ).activity("https://anime.example", "a-token"),
    ).toEqual({ kind: "refused", code: "error.linking.x" });
  });
});
