import { describe, expect, it, vi } from "vitest";
import { createIndexerClient } from "@ValenceRequests/indexers/createIndexerClient";
import { createPacer } from "@ValenceRequests/indexers/createPacer";
import { CaptchaNeeded } from "@ValenceRequests/indexers/CaptchaNeeded";
import { readDefinition } from "@ValenceRequests/cardigann/readDefinition";
import { createSiteClient } from "@ValenceRequests/cardigann/createSiteClient";
import type { SiteFetch } from "@ValenceRequests/cardigann/createSiteClient";
import type { IndexerConnection } from "@ValenceRequests/indexers/createIndexerClient";

const JACKETT: IndexerConnection = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  name: "Jackett",
  kind: "torznab",
  url: "http://jackett:9117/api/v2.0/indexers/all/results/torznab/",
  apiKey: "a-key",
  timeoutSeconds: 30,
  requestsPerMinute: null,
  categories: [],
  capabilities: null,
  definitionId: null,
  settings: {},
  session: null,
};

const CAPS =
  '<caps><searching><search available="yes" supportedParams="q"/></searching><categories><category id="2000" name="Movies"/></categories></caps>';

const FEED =
  "<rss><channel><item><title>Dune</title><link>http://jackett/dl/1</link></item></channel></rss>";

/**
 * An indexer that answers every question with the one reply.
 */
const answering = (body: string, status = 200) =>
  vi.fn<
    (
      url: string,
      init: { headers: Record<string, string>; signal: AbortSignal },
    ) => Promise<Response>
  >(() => Promise.resolve(new Response(body, { status })));

describe("createIndexerClient", () => {
  it("asks an indexer what it can do, with its key", async () => {
    const fetch = answering(CAPS);
    const client = createIndexerClient({ fetch, pacer: createPacer() });

    expect((await client.capabilities(JACKETT)).categories).toEqual([
      { id: 2000, name: "Movies", subcategories: [] },
    ]);
    expect(fetch.mock.calls[0]?.[0]).toBe(
      "http://jackett:9117/api/v2.0/indexers/all/results/torznab/api?t=caps&apikey=a-key",
    );
  });

  it("leaves the key off for an indexer that has none", async () => {
    const fetch = answering(CAPS);

    await createIndexerClient({ fetch, pacer: createPacer() }).capabilities({
      ...JACKETT,
      apiKey: "",
    });

    expect(fetch.mock.calls[0]?.[0]).not.toContain("apikey");
  });

  it("searches an indexer, and reads what it found", async () => {
    const fetch = answering(FEED);
    const found = await createIndexerClient({ fetch, pacer: createPacer() }).search(JACKETT, {
      query: "dune",
    });

    expect(found.map((release) => release.title)).toEqual(["Dune"]);
    expect(fetch.mock.calls[0]?.[0]).toContain("t=search&q=dune");
  });

  it("tells what it asked an indexer for and how much it found, without the key", async () => {
    const onAsked = vi.fn();

    await createIndexerClient({ fetch: answering(FEED), pacer: createPacer(), onAsked }).search(
      JACKETT,
      { query: "dune" },
    );

    expect(onAsked).toHaveBeenCalledWith({
      indexer: "Jackett",
      address: "http://jackett:9117/api/v2.0/indexers/all/results/torznab/api?t=search&q=dune",
      found: 1,
    });
  });

  it("waits its turn before asking an indexer with a limit", async () => {
    const turn = vi.fn(() => Promise.resolve());
    const client = createIndexerClient({ fetch: answering(CAPS), pacer: { turn } });

    await client.capabilities({ ...JACKETT, requestsPerMinute: 10 });

    expect(turn).toHaveBeenCalledWith(JACKETT.id, 10, 0, false);
  });

  it.each([
    [401, "The indexer rejected the API key"],
    [403, "The indexer rejected the API key"],
    [429, "The indexer is rate-limiting requests"],
    [502, "The indexer returned 502"],
  ])("says what an answer of %i means", async (status, reason) => {
    const client = createIndexerClient({ fetch: answering("", status), pacer: createPacer() });

    await expect(client.capabilities(JACKETT)).rejects.toThrow(reason);
  });

  it("leaves an indexer that is rate-limiting alone for as long as it asks", async () => {
    const client = createIndexerClient({
      fetch: () =>
        Promise.resolve(new Response("", { status: 429, headers: { "retry-after": "120" } })),
      pacer: createPacer(),
    });

    await expect(client.capabilities(JACKETT)).rejects.toMatchObject({
      pause: { ms: 120_000, isExact: true },
    });
  });

  it("says so when an indexer cannot be reached", async () => {
    const client = createIndexerClient({
      fetch: () => Promise.reject(new TypeError("fetch failed")),
      pacer: createPacer(),
    });

    await expect(client.capabilities(JACKETT)).rejects.toThrow("Couldn’t connect to the indexer");
  });

  it("says how long it waited for an indexer that took too long", async () => {
    const timedOut = new DOMException("The operation timed out.", "TimeoutError");
    const client = createIndexerClient({
      fetch: () => Promise.reject(timedOut),
      pacer: createPacer(),
    });

    await expect(client.search({ ...JACKETT, timeoutSeconds: 10 }, { query: "x" })).rejects.toThrow(
      "The indexer didn’t respond within 10 seconds",
    );
  });

  describe("downloading", () => {
    it("hands a magnet link straight back", async () => {
      const fetch = answering("");

      expect(
        await createIndexerClient({ fetch, pacer: createPacer() }).download(
          JACKETT,
          "magnet:?xt=urn:btih:A",
        ),
      ).toEqual({
        kind: "magnet",
        url: "magnet:?xt=urn:btih:A",
      });
      expect(fetch).not.toHaveBeenCalled();
    });

    it("fetches a torrent, or an NZB from a usenet indexer", async () => {
      const client = createIndexerClient({ fetch: answering("d8:announce"), pacer: createPacer() });

      expect(await client.download(JACKETT, "http://jackett/dl/1")).toEqual({
        kind: "torrent",
        bytes: new TextEncoder().encode("d8:announce"),
      });
      expect(
        (
          await createIndexerClient({
            fetch: answering(
              '<?xml version="1.0"?><nzb xmlns="http://www.newzbin.com/DTD/2003/nzb"/>',
            ),
            pacer: createPacer(),
          }).download({ ...JACKETT, kind: "newznab" }, "https://nzb/get/1")
        ).kind,
      ).toBe("nzb");
    });

    it("fetches through the guard, trusting only the host of the indexer", async () => {
      const plain = answering("d8:announce");
      const guarded = vi.fn(() => Promise.resolve(new Response("d8:announce")));
      const guard = vi.fn(() => guarded);
      const client = createIndexerClient({ fetch: plain, pacer: createPacer(), guard });

      await client.download(JACKETT, "http://169.254.169.254/latest/meta-data/");

      expect(guard).toHaveBeenCalledWith(["jackett:9117"]);
      expect(guarded).toHaveBeenCalledTimes(1);
      expect(plain).not.toHaveBeenCalled();
    });

    it("refuses an answer that is not a torrent or an NZB", async () => {
      const client = createIndexerClient({
        fetch: answering('{"instance-id":"i-1234"}'),
        pacer: createPacer(),
      });

      await expect(client.download(JACKETT, "http://jackett/dl/1")).rejects.toThrow();
      await expect(
        client.download({ ...JACKETT, kind: "newznab" }, "https://nzb/get/1"),
      ).rejects.toThrow();
    });

    it("hands back the magnet link a download link redirects to, as Prowlarr answers", async () => {
      const magnet = "magnet:?xt=urn:btih:8ecdddd1a683e58b23568a3664adb620a579b2d3";
      const guarded = vi.fn(() =>
        Promise.resolve(new Response(null, { status: 301, headers: { location: magnet } })),
      );
      const client = createIndexerClient({
        fetch: answering(""),
        pacer: createPacer(),
        guard: () => guarded,
      });

      await expect(
        client.download(JACKETT, "http://jackett:9117/1/download?link=a"),
      ).resolves.toEqual({ kind: "magnet", url: magnet });
    });

    it("refuses a redirect to a magnet link that carries a second address", async () => {
      const client = createIndexerClient({
        fetch: vi.fn(() =>
          Promise.resolve(
            new Response(null, {
              status: 302,
              headers: { location: "magnet:?xt=urn:btih:A http://10.0.0.5/x" },
            }),
          ),
        ),
        pacer: createPacer(),
      });

      await expect(client.download(JACKETT, "http://jackett/dl/1")).rejects.toThrow(
        "not one magnet link",
      );
    });

    it("refuses a magnet link that carries a second address", async () => {
      const client = createIndexerClient({ fetch: answering(""), pacer: createPacer() });

      await expect(
        client.download(JACKETT, "magnet:?xt=urn:btih:A\nhttp://10.0.0.5/x"),
      ).rejects.toThrow();
    });

    it("says so when the file is not there, or the indexer cannot be reached", async () => {
      await expect(
        createIndexerClient({ fetch: answering("", 404), pacer: createPacer() }).download(
          JACKETT,
          "http://j/1",
        ),
      ).rejects.toThrow("The indexer returned 404 for the download");
      await expect(
        createIndexerClient({
          fetch: () => Promise.reject(new TypeError("offline")),
          pacer: createPacer(),
        }).download(JACKETT, "http://j/1"),
      ).rejects.toThrow("Couldn’t fetch the release’s file from the indexer (TypeError: offline)");
    });

    it("says where a redirect led when following it failed", async () => {
      const guard = () =>
        vi.fn((url: string) =>
          url.startsWith("http://jackett:9117/")
            ? Promise.resolve(
                new Response(null, {
                  status: 302,
                  headers: { location: "https://tracker.example/get/1.torrent?passkey=secret" },
                }),
              )
            : Promise.reject(new TypeError("offline")),
        );

      await expect(
        createIndexerClient({ fetch: answering(""), pacer: createPacer(), guard }).download(
          JACKETT,
          "http://jackett:9117/1/download?link=a",
        ),
      ).rejects.toThrow(
        "Couldn’t fetch the release’s file from the indexer (TypeError: offline, after a redirect to https://tracker.example)",
      );
    });
  });

  describe("an indexer made from a definition", () => {
    const DEFINITION = readDefinition(`id: alpha
name: Alpha
type: public
links: [https://alpha.example/]
caps:
  categorymappings:
    - {id: 1, cat: Movies}
  modes:
    search: [q]
search:
  paths:
    - path: browse.php
  rows:
    selector: tr
  fields:
    title:
      selector: a
    download:
      selector: a
      attribute: href
`);

    const WITH_CAPTCHA = readDefinition(`id: beta
name: Beta
links: [https://beta.example/]
caps:
  modes:
    search: [q]
login:
  method: form
  path: login.php
  captcha:
    type: image
    selector: img.c
    input: code
search:
  paths:
    - path: browse.php
  rows:
    selector: tr
  fields:
    title:
      selector: a
`);

    const ALPHA = {
      ...JACKETT,
      kind: "cardigann" as const,
      url: "https://alpha.example/",
      definitionId: "alpha",
    };

    /**
     * A site answering every page with the one given, and a client that runs definitions against it.
     */
    const aSite = (
      page: string | Uint8Array,
      headers: Record<string, string> = { "content-type": "text/html" },
      onAsked?: Parameters<typeof createIndexerClient>[0]["onAsked"],
    ) => {
      const fetch = vi.fn<SiteFetch>(() => Promise.resolve(new Response(page, { headers })));

      return createIndexerClient({
        fetch: answering(""),
        pacer: createPacer(),
        definitions: (id) =>
          Promise.resolve(id === "alpha" ? DEFINITION : id === "beta" ? WITH_CAPTCHA : null),
        site: createSiteClient({ fetch }),
        ...(onAsked === undefined ? {} : { onAsked }),
      });
    };

    it("tries a search to test it, and says what it can do from its definition", async () => {
      const connection = { ...ALPHA };

      expect(
        await aSite('<table><tr><td><a href="/1">Dune</a></td></tr></table>').capabilities(
          connection,
        ),
      ).toEqual({
        categories: [{ id: 2000, name: "Movies", subcategories: [] }],
        modes: [{ mode: "search", parameters: ["q"] }],
        limit: null,
      });
      expect(connection.session).toEqual({ cookies: {}, userAgent: null });
    });

    it("searches it with the engine", async () => {
      expect(
        (
          await aSite('<table><tr><td><a href="/1">Dune</a></td></tr></table>').search(ALPHA, {
            query: "dune",
          })
        ).map((release) => release.title),
      ).toEqual(["Dune"]);
    });

    it("tells what each search asked the site and how much it found there", async () => {
      const onAsked = vi.fn();

      await aSite(
        '<table><tr><td><a href="/1">Dune</a></td></tr></table>',
        undefined,
        onAsked,
      ).search(ALPHA, { query: "dune" });

      expect(onAsked).toHaveBeenCalledWith({
        indexer: ALPHA.name,
        address: "https://alpha.example/browse.php",
        found: 1,
      });
    });

    it("makes every request to the site wait its turn, kept apart by the gap the definition asks for", async () => {
      const turn = vi.fn(() => Promise.resolve());
      const paced = readDefinition(
        `id: gamma
name: Gamma
links: [https://gamma.example/]
requestDelay: 2
caps:
  modes:
    search: [q]
search:
  paths:
    - path: browse.php
  rows:
    selector: tr
  fields:
    title:
      selector: a
`,
      );
      const client = createIndexerClient({
        fetch: answering(""),
        pacer: { turn },
        definitions: () => Promise.resolve(paced),
        site: createSiteClient({
          fetch: () =>
            Promise.resolve(
              new Response('<table><tr><td><a href="/1">Dune</a></td></tr></table>', {
                headers: { "content-type": "text/html" },
              }),
            ),
        }),
      });
      const gamma = { ...ALPHA, url: "https://gamma.example/", definitionId: "gamma" };

      await Promise.all([
        client.search(gamma, { query: "dune" }),
        client.search(gamma, { query: "arrival" }),
      ]);

      expect(turn.mock.calls).toEqual([
        [gamma.id, null, 2000, false],
        [gamma.id, null, 2000, false],
      ]);
    });

    it("fetches a release with the engine", async () => {
      expect(
        await aSite(new Uint8Array([0x64, 0x65]), {}).download(ALPHA, "https://alpha.example/dl/1"),
      ).toEqual({
        kind: "torrent",
        bytes: new Uint8Array([0x64, 0x65]),
      });
    });

    it("asks for the captcha where logging in needs one and no answer was given", async () => {
      const client = aSite('<form></form><img class="c" src="/c.png">');
      const beta = { ...ALPHA, url: "https://beta.example/", definitionId: "beta" };

      await expect(client.capabilities(beta)).rejects.toBeInstanceOf(CaptchaNeeded);
      await expect(
        client.capabilities({ ...beta, settings: { CAPTCHA: "abc" } }),
      ).resolves.toMatchObject({ limit: null });
    });

    it("goes on to test where a captcha is expected but the page shows none", async () => {
      const client = aSite("<form></form>");

      await expect(
        client.capabilities({ ...ALPHA, url: "https://beta.example/", definitionId: "beta" }),
      ).resolves.toMatchObject({
        limit: null,
      });
    });

    it("says so where its definition is no longer in the catalogue", async () => {
      await expect(
        aSite("").search({ ...ALPHA, definitionId: "gone" }, { query: "x" }),
      ).rejects.toThrow("The definition for this indexer is no longer in the catalogue");
      await expect(
        createIndexerClient({ fetch: answering(""), pacer: createPacer() }).search(
          { ...ALPHA, definitionId: null },
          { query: "x" },
        ),
      ).rejects.toThrow("The definition for this indexer is no longer in the catalogue");
    });
  });
});
