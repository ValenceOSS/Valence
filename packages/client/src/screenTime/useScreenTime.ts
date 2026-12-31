import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { screenTimeQueries } from "@ValenceClient/query/screenTimeQueries";
import type { ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import { isLockedOut } from "@ValenceClient/screenTime/isLockedOut";

const RUNS_LOW_AT_SECONDS = 300;

/**
 * Where the profile watching on this device stands with its screen time, for every screen to agree
 * on: whether it is kept out of everything for now, how many minutes it has left while they run
 * down, whether it has reached its last five, and whether the first answer is still on its way, so
 * nothing is drawn behind a cover that is about to fall. A server without screen time, or one that
 * could not be asked, keeps nobody out, since the server is what refuses, and
 * asking it again after that holds nothing back, so the screens behind are not taken away meanwhile.
 *
 * @param isWanted - Whether anybody is watching yet to ask about.
 * @param onRunningLow - Told once as the last five minutes begin, to warn whoever is watching.
 * @returns The standing and what follows from it.
 */
const useScreenTime = (isWanted: boolean, onRunningLow?: () => void) => {
  const asked = useQuery({ ...screenTimeQueries.mine(), enabled: isWanted, retry: false });
  const standing: ScreenTimeStanding | null = isWanted ? (asked.data ?? null) : null;
  const left =
    standing?.state === "counting" && standing.leftSeconds !== null ? standing.leftSeconds : null;
  const isRunningLow = left !== null && left <= RUNS_LOW_AT_SECONDS;
  const wasRunningLow = useRef(true);

  useEffect(() => {
    if (isRunningLow && !wasRunningLow.current) {
      onRunningLow?.();
    }

    wasRunningLow.current = isRunningLow || asked.data === undefined;
  }, [isRunningLow, onRunningLow, asked.data]);

  return {
    standing,
    isSettling: isWanted && asked.isPending && !asked.isFetched,
    isLockedOut: isLockedOut(standing),
    minutesLeft: left === null ? null : Math.ceil(left / 60),
    isRunningLow,
  };
};

export { useScreenTime };
