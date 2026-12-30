import { describe, expect, it } from "vitest";
import { z } from "zod";
import { onlyUsedStrings } from "./onlyUsedStrings";

const ENGLISH_ID = "/repo/packages/i18n/src/locales/en.json";

/**
 * Reads the strings a filled chunk carries.
 *
 * @param code - The chunk.
 * @returns The strings, by key.
 */
const keptIn = (code: string): Record<string, string> =>
  z
    .record(z.string(), z.string())
    .parse(
      JSON.parse(
        z.string().parse(JSON.parse(/JSON\.parse\((".*?[^\\]")\)/u.exec(code)?.[1] ?? '""')),
      ),
    );

describe("onlyUsedStrings", () => {
  it("fills the placeholder, in any quotes and every copy, with only the strings the build named", () => {
    const plugin = onlyUsedStrings();

    expect(plugin.transform("{}", ENGLISH_ID)?.code).toBe('"__VALENCE_STRINGS_USED__"');
    expect(plugin.transform("t('common.save')", "/repo/apps/docs/src/Page.tsx")).toBeNull();
    expect(plugin.transform("t('common.cancel')", "/repo/node_modules/x/index.js")).toBeNull();

    const once = plugin.renderChunk('const E="__VALENCE_STRINGS_USED__";')?.code ?? "";
    const twice =
      plugin.renderChunk("a='__VALENCE_STRINGS_USED__';b=`__VALENCE_STRINGS_USED__`")?.code ?? "";

    expect(Object.keys(keptIn(once))).toEqual(["common.save"]);
    expect(twice).not.toContain("__VALENCE_STRINGS_USED__");
    expect(plugin.renderChunk("const nothing = 1;")).toBeNull();
    expect(() => {
      plugin.generateBundle();
    }).not.toThrow();
  });

  it("fails the build where it trimmed the strings but found nowhere to put them", () => {
    const plugin = onlyUsedStrings();

    plugin.transform("{}", ENGLISH_ID);
    plugin.renderChunk('const E = JSON.parse("something else");');

    expect(() => {
      plugin.generateBundle();
    }).toThrow("no placeholder to fill");
  });

  it("runs only for a build", () => {
    expect(onlyUsedStrings().apply).toBe("build");
  });
});
