import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAppPasswords } from "@ValenceClient/plugins/fetchAppPasswords";
import { fetchInstalledPlugins } from "@ValenceClient/plugins/fetchInstalledPlugins";
import { fetchPluginCatalogue } from "@ValenceClient/plugins/fetchPluginCatalogue";
import { fetchPluginContributions } from "@ValenceClient/plugins/fetchPluginContributions";
import { fetchPluginHomeRowChoices } from "@ValenceClient/plugins/fetchPluginHomeRowChoices";
import { fetchPluginHomeRows } from "@ValenceClient/plugins/fetchPluginHomeRows";
import { fetchPluginRemoval } from "@ValenceClient/plugins/fetchPluginRemoval";
import { fetchPluginSurface } from "@ValenceClient/plugins/fetchPluginSurface";
import { aPlugin } from "@ValenceClient/testing/aPlugin";

const fetchMock = vi.fn<(input: string) => Promise<Response>>();

const answer = (body: object, status = 200) => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("plugin reads", () => {
  it("reads the app passwords made for a plugin, never their secrets", async () => {
    const kept = {
      address: "https://valence.test/api/plugins/music/routes",
      routes: [{ id: "rest", title: "Music apps" }],
      passwords: [],
    };

    answer(kept);

    await expect(fetchAppPasswords("music")).resolves.toEqual(kept);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/plugins/music/app-passwords");
  });

  it("reads the home rows plugins add, and the rows on offer, refusing what is not either", async () => {
    const rows = {
      rows: [
        {
          pluginId: "trending",
          pluginName: "Trending",
          rowId: "hot",
          title: "Hot right now",
          items: [],
        },
      ],
    };
    const offered = {
      rows: [
        {
          pluginId: "trending",
          pluginName: "Trending",
          rowId: "hot",
          title: "Hot right now",
          isChosen: true,
        },
      ],
    };

    answer(rows);

    await expect(fetchPluginHomeRows()).resolves.toEqual(rows);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/plugins/home-rows");

    answer(offered);

    await expect(fetchPluginHomeRowChoices()).resolves.toEqual(offered);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/plugins/home-row-choices");

    answer({ rows: [{ pluginId: "trending" }] });

    await expect(fetchPluginHomeRows()).rejects.toThrow();

    answer({ rows: [{ pluginId: "trending" }] });

    await expect(fetchPluginHomeRowChoices()).rejects.toThrow();
  });

  it("reads the installed plugins, and the keys trusted beside Valence’s, none from an older server", async () => {
    answer({
      plugins: [aPlugin()],
      redirectUri: "https://valence.test/api/plugins/oauth/callback",
    });

    await expect(fetchInstalledPlugins()).resolves.toEqual({
      plugins: [aPlugin()],
      redirectUri: "https://valence.test/api/plugins/oauth/callback",
      trustedKeys: [],
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/plugins");
  });

  it("reads the catalogue, reachable or not", async () => {
    answer({ isReachable: false, problem: verbatimMessage("Offline"), plugins: [] });

    await expect(fetchPluginCatalogue()).resolves.toEqual({
      isReachable: false,
      problem: verbatimMessage("Offline"),
      signedBy: null,
      plugins: [],
    });
  });

  it("reads what plugins add, with no download clients, sources or apps from a server too old to say", async () => {
    answer({ pages: [], panels: [], themes: [], nodes: [] });

    await expect(fetchPluginContributions()).resolves.toEqual({
      pages: [],
      panels: [],
      themes: [],
      downloadClients: [],
      sources: [],
      apps: [],
      nodes: [],
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/plugins/contributions?places=title,series,album,artist,playlist,book",
    );
  });

  it("reads what removing a plugin would take with it", async () => {
    const removal = {
      bytesKept: 10,
      people: 1,
      accounts: [],
      themes: 0,
      nodes: 0,
      webhooks: 0,
      appPasswords: 0,
      keepsEarlierVersion: false,
    };

    answer(removal);

    await expect(fetchPluginRemoval("music-import")).resolves.toEqual(removal);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/plugins/music-import/removal");
  });

  it("reads a page, and refuses one that breaks the building blocks", async () => {
    answer({ blocks: [{ type: "heading", text: "Hello" }] });

    await expect(
      fetchPluginSurface({ kind: "page", pluginId: "anilist", pageId: "tracking" }),
    ).resolves.toEqual({
      blocks: [{ type: "heading", text: "Hello" }],
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/plugins/anilist/pages/tracking?draws=toggleActions",
    );

    answer({ blocks: [{ type: "script", text: "alert(1)" }] });

    await expect(
      fetchPluginSurface({ kind: "page", pluginId: "anilist", pageId: "tracking" }),
    ).rejects.toThrow();
  });

  it("asks for a panel beside what it is shown with", async () => {
    answer({ blocks: [] });

    await fetchPluginSurface({
      kind: "panel",
      pluginId: "anilist",
      panelId: "score",
      on: "series",
      subjectId: "s1",
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/plugins/anilist/panels/score?kind=series&subject=s1&draws=toggleActions",
    );
  });
});
