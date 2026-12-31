import type { BrowserPlayerGap } from "@ValenceClient/playback/BrowserPlayerGap";
import type { BrowserPlayerNeeds } from "@ValenceClient/playback/BrowserPlayerNeeds";

/**
 * What stands in the way of a browser playing video with Valence's own player, taking the first
 * thing missing in the order somebody could do something about it: the address, then what the
 * browser itself lacks, and last the formats, where everything is there but none of them plays.
 *
 * @param browser - What this browser has.
 * @returns What is missing.
 */
const whyNoBrowserPlayer = async (browser: BrowserPlayerNeeds): Promise<BrowserPlayerGap> => {
  if (!browser.isSecureContext) {
    return "address";
  }

  if (!browser.hasVideoDecoder) {
    return "decoder";
  }

  if (!browser.hasMediaSource) {
    return "streaming";
  }

  const hasGpu = await browser.hasGpu().catch(() => false);

  return hasGpu ? "codecs" : "gpu";
};

export { whyNoBrowserPlayer };
