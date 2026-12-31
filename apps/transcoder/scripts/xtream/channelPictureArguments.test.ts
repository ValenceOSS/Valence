import { describe, expect, it } from "vitest";
import { channelPictureArguments } from "@ValenceTranscoder/xtream/channelPictureArguments";

describe("channelPictureArguments", () => {
  it("draws the channel name and the time", () => {
    const filters = channelPictureArguments("UK News 1")[13];

    expect(filters).toContain("drawtext=text='UK News 1'");
    expect(filters).toContain("drawtext=text='%{localtime}'");
  });

  it("drops from the name anything the filter graph would read as its own", () => {
    expect(channelPictureArguments("It's: [a,b];c\\d")[13]).toContain("drawtext=text='Its abcd'");
  });

  it("labels a recording with where it starts and ends it after its programme", () => {
    const args = channelPictureArguments("UK News 1", { from: "2026-12-04:09-00", minutes: 60 });

    expect(args[13]).toContain("drawtext=text='Catch-up from 2026-12-04 09-00'");
    expect(args.slice(args.indexOf("-t"), args.indexOf("-t") + 2)).toStrictEqual(["-t", "3600"]);
  });
});
