import { describe, expect, it } from "vitest";
import { PluginManifestSchema } from "@ValenceSDK/manifest/PluginManifestSchema";
import { aPluginHostForTest } from "@ValenceServer/plugins/broker/aPluginHostForTest";
import { createMemoryPluginStore } from "@ValenceServer/plugins/store/createMemoryPluginStore";
import { personForPlugin } from "@ValenceServer/plugins/children/personForPlugin";

const SUITABLE = PluginManifestSchema.parse({
  manifestVersion: 2,
  id: "gentle",
  name: "Gentle picks",
  version: "1.0.0",
  apiVersion: "^1.7",
  author: { name: "Tester" },
  description: "Calm things to watch.",
  suitableForChildren: true,
});

const SILENT = PluginManifestSchema.parse({ ...SUITABLE, suitableForChildren: false });

const build = () => ({ host: aPluginHostForTest(), store: createMemoryPluginStore() });

describe("personForPlugin", () => {
  it("knows a grown-up to any plugin", async () => {
    await expect(
      personForPlugin(build(), { id: "gentle", manifest: SILENT }, "p1"),
    ).resolves.toMatchObject({ id: "p1", isChild: false });
  });

  it("knows a child only to a plugin that may serve them", async () => {
    const from = build();

    await expect(
      personForPlugin(from, { id: "gentle", manifest: SILENT }, "child-1"),
    ).resolves.toBeNull();
    await expect(
      personForPlugin(from, { id: "gentle", manifest: SUITABLE }, "child-1"),
    ).resolves.toMatchObject({ id: "child-1", isChild: true });

    await from.store.keepFromChild("gentle", "child-1", true);

    await expect(
      personForPlugin(from, { id: "gentle", manifest: SUITABLE }, "child-1"),
    ).resolves.toBeNull();
    await expect(
      personForPlugin(from, { id: "gentle", manifest: SUITABLE }, "child-2"),
    ).resolves.not.toBeNull();
  });

  it("knows nobody behind a profile that is gone", async () => {
    const from = build();

    from.host.profiles.read = () => Promise.resolve(null);

    await expect(
      personForPlugin(from, { id: "gentle", manifest: SUITABLE }, "p1"),
    ).resolves.toBeNull();
  });
});
