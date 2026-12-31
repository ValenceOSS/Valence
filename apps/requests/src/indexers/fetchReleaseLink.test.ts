import { describe, expect, it, vi } from "vitest";
import { fetchReleaseLink } from "@ValenceRequests/indexers/fetchReleaseLink";

const MAGNET = "magnet:?xt=urn:btih:8ecdddd1a683e58b23568a3664adb620a579b2d3&dn=Some.Film.2010";

/**
 * An indexer that answers each address it is asked for from a table, and nothing for the rest.
 *
 * @param answers - What each address answers.
 * @returns What asks it.
 */
const indexerAnswering = (answers: Record<string, () => Response>) =>
  vi.fn((url: string, _init: { redirect: "manual" }) =>
    Promise.resolve(answers[url]?.() ?? new Response("", { status: 404 })),
  );

/**
 * A redirect to an address.
 *
 * @param location - Where to.
 * @param status - Which kind.
 * @returns The answer.
 */
const redirectTo = (location: string, status = 301): Response =>
  new Response(null, { status, headers: { location } });

describe("fetchReleaseLink", () => {
  it("hands back the magnet link a download link redirects to, as Prowlarr answers", async () => {
    const reach = indexerAnswering({
      "http://prowlarr:9696/1/download?link=a": () => redirectTo(MAGNET),
    });

    await expect(
      fetchReleaseLink(reach, "http://prowlarr:9696/1/download?link=a", AbortSignal.timeout(1000)),
    ).resolves.toEqual({ kind: "magnet", url: MAGNET });
    expect(reach).toHaveBeenCalledTimes(1);
    expect(reach.mock.calls[0]?.[1]).toMatchObject({ redirect: "manual" });
  });

  it("follows a redirect to another address, relative or not, to the file", async () => {
    const reach = indexerAnswering({
      "http://prowlarr:9696/1/download?link=a": () => redirectTo("/files/1.torrent", 302),
      "http://prowlarr:9696/files/1.torrent": () =>
        redirectTo("https://tracker.example/get/1.torrent", 307),
      "https://tracker.example/get/1.torrent": () => new Response("d8:announce"),
    });

    const redirects: string[] = [];
    const link = await fetchReleaseLink(
      reach,
      "http://prowlarr:9696/1/download?link=a",
      AbortSignal.timeout(1000),
      (to) => {
        redirects.push(to.toString());
      },
    );

    expect(link.kind).toBe("answer");
    expect(link.kind === "answer" ? await link.response.text() : null).toBe("d8:announce");
    expect(reach).toHaveBeenCalledTimes(3);
    expect(redirects).toEqual([
      "http://prowlarr:9696/files/1.torrent",
      "https://tracker.example/get/1.torrent",
    ]);
  });

  it("hands back an answer that is not a redirect as it is", async () => {
    const reach = indexerAnswering({});

    const link = await fetchReleaseLink(reach, "http://j/1", AbortSignal.timeout(1000));

    expect(link.kind === "answer" ? link.response.status : null).toBe(404);
  });

  it("gives up on a link that redirects for ever", async () => {
    const reach = vi.fn(() => Promise.resolve(redirectTo("http://j/again")));

    await expect(fetchReleaseLink(reach, "http://j/1", AbortSignal.timeout(1000))).rejects.toThrow(
      "too many redirects",
    );
    expect(reach).toHaveBeenCalledTimes(6);
  });
});
