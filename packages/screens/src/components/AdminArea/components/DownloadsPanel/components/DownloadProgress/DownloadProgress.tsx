import { cn } from "@ValenceLabs/core/functions/cn";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import type { DownloadProgressProps } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadProgress/DownloadProgress.types";
import { t } from "@ValenceI18n/t";

/**
 * How far one download has got, the same in Valence's own queue and in a connected app's: the share
 * done with how much has arrived beside it where that is known, over a bar in the colour of how the
 * download is doing. The bar is as wide as its column, which a column sized to what it holds keeps
 * to the widest of those words, so it takes no more room than they need. While a download is still learning how large it is, the bar
 * slides rather than sitting empty, and no share is given. A download that has failed is shown
 * without a bar, since its badge already says all a bar could.
 *
 * @param title - What is downloading, for the bar's name.
 * @param label - The bar's name where it measures something other than the download, such as its
 *   import.
 * @param progress - How far it has got, from nothing to done.
 * @param tone - The colour of the bar, from how the download is doing.
 * @param isMeasuring - Whether it does not know yet how large it is.
 * @param hasBar - Whether to draw the bar, rather than the share alone.
 * @param children - How much has arrived, where that is known.
 */
const DownloadProgress = ({
  title,
  label,
  progress,
  tone = "primary",
  isMeasuring = false,
  hasBar = true,
  children,
}: DownloadProgressProps) => (
  <span className="flex w-full min-w-28 flex-col gap-2">
    <span className="flex items-baseline justify-between gap-3">
      {isMeasuring ? (
        <span className="text-sm text-muted">—</span>
      ) : (
        <FormattedNumber
          value={Math.floor(progress * 100)}
          suffix="%"
          className={cn(
            "text-sm font-medium tabular-nums",
            tone === "quiet" || tone === "error" ? "text-muted" : "text-text",
          )}
        />
      )}

      {children === undefined || children === null ? null : (
        <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-muted">
          {children}
        </span>
      )}
    </span>

    {hasBar ? (
      <Progress
        label={label ?? t("common.howFarTitleHasDownloaded", { title })}
        value={isMeasuring ? null : Math.round(progress * 1000) / 10}
        tone={tone}
        full
      />
    ) : null}
  </span>
);

DownloadProgress.displayName = "DownloadProgress";

export { DownloadProgress };
