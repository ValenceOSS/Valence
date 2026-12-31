import { describe, expect, it, vi } from "vitest";
import { checkMusicBrainzServer } from "@ValenceServer/music/web/checkMusicBrainzServer";

const addressOf = (input: string | URL | Request): string =>
  typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

const NIRVANA = "5b11f4ce-a62d-471e-81fc-a69a8278c7da";

const aServer = (url: string): Response =>
  url.includes("query=") ? Response.json({ artists: [] }) : Response.json({ id: NIRVANA });

const answering = (byPath: (url: string) => Response | null) =>
  vi.fn<typeof fetch>((input) => {
    const answer = byPath(addressOf(input));

    return answer === null ? Promise.reject(new TypeError("refused")) : Promise.resolve(answer);
  });

describe("checkMusicBrainzServer", () => {
  it("says a server answering lookups and searches answers, asking it on its own address", async () => {
    const reach = answering(aServer);

    expect(await checkMusicBrainzServer("http://192.168.1.20:5000/", "Valence", reach)).toBe(
      "answers",
    );
    expect(reach.mock.calls.map(([url]) => addressOf(url))).toEqual([
      "http://192.168.1.20:5000/ws/2/artist/5b11f4ce-a62d-471e-81fc-a69a8278c7da?fmt=json",
      "http://192.168.1.20:5000/ws/2/artist/?query=nirvana&limit=1&fmt=json",
    ]);
  });

  it("says a server that refuses, fails or sends no JSON cannot be reached", async () => {
    expect(
      await checkMusicBrainzServer(
        "http://mb:5000",
        "Valence",
        answering(() => null),
      ),
    ).toBe("unreachable");
    expect(
      await checkMusicBrainzServer(
        "http://mb:5000",
        "Valence",
        answering(() => new Response("down", { status: 502 })),
      ),
    ).toBe("unreachable");
    expect(
      await checkMusicBrainzServer(
        "http://mb:5000",
        "Valence",
        answering(() => new Response("<html></html>")),
      ),
    ).toBe("unreachable");
  });

  it("says a server that looks up but cannot search has no search", async () => {
    const reach = answering((url) =>
      url.includes("query=") ? new Response("", { status: 500 }) : aServer(url),
    );

    expect(await checkMusicBrainzServer("http://mb:5000", "Valence", reach)).toBe("searchless");
  });

  it("takes an answer that is not the artist, or not a list of artists, as no answer", async () => {
    expect(
      await checkMusicBrainzServer(
        "http://mb:5000",
        "Valence",
        answering(() => Response.json({ error: "Not found" })),
      ),
    ).toBe("unreachable");
    expect(
      await checkMusicBrainzServer(
        "http://mb:5000",
        "Valence",
        answering((url) =>
          url.includes("query=") ? Response.json({ error: "search unavailable" }) : aServer(url),
        ),
      ),
    ).toBe("searchless");
  });

  it("says an address that cannot be read cannot be reached, without asking anything", async () => {
    const reach = answering(() => Response.json({}));

    expect(await checkMusicBrainzServer("not an address", "Valence", reach)).toBe("unreachable");
    expect(reach).not.toHaveBeenCalled();
  });
});
