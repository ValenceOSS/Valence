import { useEffect, useState } from "react";
import { readBrowserPlayer } from "@ValenceScreens/playback/readBrowserPlayer";
import type { BrowserPlayer } from "@ValenceScreens/playback/BrowserPlayer";

const NOT_ANSWERED: BrowserPlayer = { state: "missing", gap: "codecs" };

/**
 * Whether Valence's own player can play video in this browser, checking while the answer comes
 * and taking a check that fails to answer as one that found nothing to play.
 *
 * @returns Checking, ready, partly with what it lacks, or missing with what it lacks.
 */
const useBrowserPlayer = (): BrowserPlayer => {
  const [player, setPlayer] = useState<BrowserPlayer>({ state: "checking" });

  useEffect(() => {
    let isCurrent = true;

    void readBrowserPlayer()
      .catch(() => NOT_ANSWERED)
      .then((answer) => {
        if (isCurrent) {
          setPlayer(answer);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  return player;
};

export { useBrowserPlayer };
