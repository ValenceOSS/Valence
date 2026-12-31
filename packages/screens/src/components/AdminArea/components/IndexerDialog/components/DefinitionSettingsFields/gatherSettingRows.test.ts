import { describe, expect, it } from "vitest";
import { gatherSettingRows } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/DefinitionSettingsFields/gatherSettingRows";
import type { IndexerDefinitionSetting } from "@ValenceContracts/schemas/IndexerDefinition";

const setting = (
  name: string,
  kind: IndexerDefinitionSetting["kind"],
  label = name,
  detail: string | null = null,
): IndexerDefinitionSetting => ({
  name,
  kind,
  label,
  detail,
  default: null,
  options: [],
  isSecret: false,
});

describe("gatherSettingRows", () => {
  it("puts a titled note with the setting written before it", () => {
    const { rows, general } = gatherSettingRows([
      setting("uploader", "text", "Filter by uploader"),
      setting("info_uploader", "info", "About filtering by uploader", "Case sensitive."),
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0]?.notes).toEqual(["Case sensitive."]);
    expect(general).toEqual([]);
  });

  it("keeps an untitled note, or one with no setting before it, as about the site", () => {
    const { rows, general } = gatherSettingRows([
      setting("info_first", "info", "About the site", "Read this first."),
      setting("sort", "select", "Sort"),
      setting("info_check", "info", "info_check", "It checks browsers."),
    ]);

    expect(rows[0]?.notes).toEqual([]);
    expect(general).toEqual(["Read this first.", "It checks browsers."]);
  });

  it("passes over a note with nothing in it", () => {
    expect(gatherSettingRows([setting("info_empty", "info", "About", "  ")])).toEqual({
      rows: [],
      general: [],
    });
  });
});
