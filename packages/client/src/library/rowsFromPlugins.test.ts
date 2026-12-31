import { describe, expect, it } from "vitest";
import { aMediaSummary } from "@ValenceClient/testing/aMediaSummary";
import { t } from "@ValenceI18n/t";
import { rowsFromPlugins } from "@ValenceClient/library/rowsFromPlugins";

const LIBRARY = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

const ELSEWHERE = "3f2504e0-4f89-41d3-9a0c-0305e82c3302";

describe("rowsFromPlugins", () => {
  it("names each row after its plugin and keeps to the libraries watched from", () => {
    const here = aMediaSummary({ id: "here", libraryId: LIBRARY });

    expect(
      rowsFromPlugins(
        [
          {
            pluginId: "gentle",
            pluginName: "Gentle picks",
            rowId: "calm",
            title: "Calm",
            items: [here, aMediaSummary({ id: "away", libraryId: ELSEWHERE })],
          },
        ],
        [LIBRARY],
      ),
    ).toEqual([
      {
        id: "plugin:gentle:calm",
        title: t("client.library.useHomeRows.titleFromPluginName", {
          title: "Calm",
          pluginName: "Gentle picks",
        }),
        items: [here],
      },
    ]);
  });

  it("has none while they are being read", () => {
    expect(rowsFromPlugins(undefined, [LIBRARY])).toEqual([]);
  });
});
