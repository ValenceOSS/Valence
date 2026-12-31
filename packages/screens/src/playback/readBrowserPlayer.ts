import { whyNoBrowserPlayer } from "@ValenceClient/playback/whyNoBrowserPlayer";
import { hasAGpuAdapter } from "@ValenceScreens/playback/hasAGpuAdapter";
import { readEngineSupport } from "@ValenceScreens/playback/readEngineSupport";
import type { BrowserPlayer } from "@ValenceScreens/playback/BrowserPlayer";

/**
 * Whether Valence's own player can play video in this browser: ready where it decodes video here,
 * partly where it can only repackage what the browser decodes, with what keeps it from the rest, and
 * missing where it can do neither, with what stands in its way.
 *
 * @returns Ready, partly with what it lacks, or missing with what it lacks.
 */
const readBrowserPlayer = async (): Promise<BrowserPlayer> => {
  const support = await readEngineSupport();
  if (support.videoCodecs.length > 0) {
    return { state: "ready" };
  }

  return {
    state: support.remuxVideoCodecs.length > 0 ? "partial" : "missing",
    gap: await whyNoBrowserPlayer({
      isSecureContext: window.isSecureContext,
      hasVideoDecoder: typeof VideoDecoder !== "undefined",
      hasMediaSource: typeof MediaSource !== "undefined",
      hasGpu: hasAGpuAdapter,
    }),
  };
};

export { readBrowserPlayer };
