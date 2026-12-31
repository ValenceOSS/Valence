import { describe, expect, it } from "vitest";
import { whyNoBrowserPlayer } from "@ValenceClient/playback/whyNoBrowserPlayer";

const EVERYTHING = {
  isSecureContext: true,
  hasVideoDecoder: true,
  hasMediaSource: true,
  hasGpu: () => Promise.resolve(true),
};

describe("whyNoBrowserPlayer", () => {
  it("blames the address before anything the browser lacks", async () => {
    expect(
      await whyNoBrowserPlayer({ ...EVERYTHING, isSecureContext: false, hasVideoDecoder: false }),
    ).toBe("address");
  });

  it("says the browser cannot decode video itself", async () => {
    expect(await whyNoBrowserPlayer({ ...EVERYTHING, hasVideoDecoder: false })).toBe("decoder");
  });

  it("says the browser cannot stream into its own player", async () => {
    expect(await whyNoBrowserPlayer({ ...EVERYTHING, hasMediaSource: false })).toBe("streaming");
  });

  it("says there is no graphics card to draw with, however the asking goes", async () => {
    expect(await whyNoBrowserPlayer({ ...EVERYTHING, hasGpu: () => Promise.resolve(false) })).toBe(
      "gpu",
    );
    expect(
      await whyNoBrowserPlayer({ ...EVERYTHING, hasGpu: () => Promise.reject(new Error("lost")) }),
    ).toBe("gpu");
  });

  it("blames the formats where everything else is there", async () => {
    expect(await whyNoBrowserPlayer(EVERYTHING)).toBe("codecs");
  });
});
