import { describe, expect, it } from "vitest";
import { PluginManifestSchema } from "@ValenceSDK/manifest/PluginManifestSchema";
import { mayServeChild } from "@ValenceServer/plugins/children/mayServeChild";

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

describe("mayServeChild", () => {
  it("lets a plugin that says it is suitable serve a child, until it is turned off for them", () => {
    const plugin = { id: "gentle", manifest: SUITABLE };

    expect(mayServeChild(plugin, [])).toBe(true);
    expect(mayServeChild(plugin, ["another"])).toBe(true);
    expect(mayServeChild(plugin, ["gentle"])).toBe(false);
  });

  it("keeps every other plugin away from a child", () => {
    const { suitableForChildren: _said, ...silent } = SUITABLE;

    expect(mayServeChild({ id: "gentle", manifest: silent }, [])).toBe(false);
    expect(
      mayServeChild({ id: "gentle", manifest: { ...silent, suitableForChildren: false } }, []),
    ).toBe(false);
  });
});
