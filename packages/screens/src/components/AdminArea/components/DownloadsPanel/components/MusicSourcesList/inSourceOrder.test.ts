import { describe, expect, it } from "vitest";
import { inSourceOrder } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/MusicSourcesList/inSourceOrder";

const ALL = ["soulseek", "torrent", "usenet"] as const;

describe("inSourceOrder", () => {
  it("keeps a kind the server lacks after those offered", () => {
    expect(inSourceOrder(["usenet", "torrent"], [...ALL], ["torrent", "usenet"])).toEqual([
      "usenet",
      "torrent",
      "soulseek",
    ]);
  });

  it("refuses rows missing a kind offered, naming one twice, or naming what is not offered", () => {
    expect(inSourceOrder(["usenet", "soulseek"], [...ALL], ALL)).toBeNull();
    expect(inSourceOrder(["usenet", "usenet", "torrent"], [...ALL], ALL)).toBeNull();
    expect(inSourceOrder(["usenet", "direct"], [...ALL], ["torrent", "usenet"])).toBeNull();
  });
});
