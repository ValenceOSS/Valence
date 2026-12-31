import { describe, expect, it } from "vitest";
import { giveUpRulesOf } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/giveUpRulesOf";

describe("giveUpRulesOf", () => {
  it("gives a torrent client every rule", () => {
    expect(giveUpRulesOf("qbittorrent", null)).toEqual([
      "metadataMinutes",
      "stalledMinutes",
      "slowMinutes",
      "refusesUnknownFiles",
    ]);
    expect(giveUpRulesOf("transmission", null)).toHaveLength(4);
  });

  it("gives a Usenet client or direct downloads only the rule for being too slow", () => {
    expect(giveUpRulesOf("sabnzbd", null)).toEqual(["slowMinutes"]);
    expect(giveUpRulesOf("nzbget", null)).toEqual(["slowMinutes"]);
    expect(giveUpRulesOf("direct", null)).toEqual(["slowMinutes"]);
  });

  it("goes by what a plugin’s client fetches", () => {
    expect(giveUpRulesOf("plugin", { protocol: "torrent" })).toHaveLength(4);
    expect(giveUpRulesOf("plugin", { protocol: "usenet" })).toEqual(["slowMinutes"]);
    expect(giveUpRulesOf("plugin", null)).toEqual(["slowMinutes"]);
  });
});
