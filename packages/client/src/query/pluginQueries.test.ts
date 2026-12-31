import { describe, expect, it, vi } from "vitest";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";

vi.mock("@ValenceClient/plugins/fetchInstalledPlugins", () => ({
  fetchInstalledPlugins: () => Promise.resolve(["installed"]),
}));
vi.mock("@ValenceClient/plugins/fetchPluginCatalogue", () => ({
  fetchPluginCatalogue: () => Promise.resolve("catalogue"),
}));
vi.mock("@ValenceClient/plugins/fetchPluginContributions", () => ({
  fetchPluginContributions: () => Promise.resolve("contributions"),
}));
vi.mock("@ValenceClient/plugins/fetchPluginSurface", () => ({
  fetchPluginSurface: () => Promise.resolve("surface"),
}));

const PLACE = { kind: "page", pluginId: "anilist", pageId: "tracking" } as const;

describe("pluginQueries", () => {
  it("keeps every plugin query under one key, so one invalidation reads them all again", () => {
    for (const query of [
      pluginQueries.installed(),
      pluginQueries.catalogue(),
      pluginQueries.contributions(),
      pluginQueries.surface(PLACE),
    ]) {
      expect(query.queryKey[0]).toBe("plugins");
    }

    expect(pluginQueries.surface(PLACE).queryKey).toEqual(["plugins", "surface", PLACE]);
  });
});
