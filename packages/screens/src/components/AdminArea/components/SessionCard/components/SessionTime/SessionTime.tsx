import { useEffect, useState } from "react";
import { TruncatedText } from "@ValenceLabs/core/components/TruncatedText/TruncatedText";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { useRunningPosition } from "@ValenceScreens/admin/useRunningPosition";
import type { SessionTimeProps } from "@ValenceScreens/components/AdminArea/components/SessionCard/components/SessionTime/SessionTime.types";
import { t } from "@ValenceI18n/t";

const TICK_MS = 1000;

/**
 * How far a session has got: the time it is at and how long it runs for, that a video's player has
 * not said yet, where it reads a page and how far through the book that is, or, with nothing
 * playing, how long it has been open, counting up.
 *
 * @param session - The session.
 * @param now - The clock, in milliseconds.
 */
const SessionTime = ({ session, now = Date.now }: SessionTimeProps) => {
  const { playback, listening, bookListening, reading } = session;
  const heard = listening ?? bookListening;
  const at = playback?.health ?? heard;
  const running = useRunningPosition(playback);
  const isIdle = playback === null && heard === null && reading === null;
  const [clock, setClock] = useState(now);

  useEffect(() => {
    if (!isIdle) {
      return undefined;
    }

    const ticking = setInterval(() => {
      setClock(now());
    }, TICK_MS);

    return () => {
      clearInterval(ticking);
    };
  }, [isIdle, now]);

  const said =
    at !== null
      ? [
          formatDuration(running ?? at.positionSeconds),
          at.durationSeconds > 0 ? formatDuration(at.durationSeconds) : null,
        ]
      : playback !== null
        ? [t("screens.adminArea.sessionStatsDialog.notReportedYet")]
        : reading !== null
          ? [
              reading.pageNumber === null
                ? null
                : t("common.pageValue", { value: reading.pageNumber + 1 }),
              reading.fraction === null
                ? null
                : t("common.percent", { value: Math.round(reading.fraction * 100) }),
            ]
          : [formatDuration((clock - session.connectedAt) / 1000)];

  return (
    <TruncatedText
      text={said.filter((part) => part !== null).join(" - ")}
      className="text-[0.8125rem] font-semibold tabular-nums text-text"
    />
  );
};

SessionTime.displayName = "SessionTime";

export { SessionTime };
