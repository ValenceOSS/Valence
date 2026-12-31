import { cn } from "@ValenceLabs/core/functions/cn";
import { describeDownloadHold } from "@ValenceClient/requests/describeDownloadHold";
import { describeDownloadProgress } from "@ValenceScreens/components/RequestsPage/components/RequestsList/describeDownloadProgress";
import type { DownloadProgressReadoutProps } from "@ValenceScreens/components/DownloadProgressReadout/DownloadProgressReadout.types";

/**
 * How far a download has got, for whoever is waiting on it: the percentage, whether it is paused,
 * stalled or failed, then how much has arrived, how fast and how long is left, every number rolling
 * as it changes.
 *
 * @param progress - How the download is going.
 * @param className - Extra classes for the caller's own colour and layout.
 */
const DownloadProgressReadout = ({ progress, className }: DownloadProgressReadoutProps) => {
  const facts = describeDownloadProgress(progress);
  const hold = describeDownloadHold(progress.state);

  return (
    <span className={cn("text-xs tabular-nums", className)}>
      {`${new Intl.NumberFormat().format(Math.floor(progress.progress * 100))}%`}
      {hold === null ? null : <> · {hold}</>}
      {facts === null ? null : <> · {facts}</>}
    </span>
  );
};

DownloadProgressReadout.displayName = "DownloadProgressReadout";

export { DownloadProgressReadout };
