import { ShareBar } from "@ValenceLabs/core/components/ShareBar/ShareBar";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { formatBytes } from "@ValenceCore/functions/formatBytes";

import { cacheRows } from "@ValenceScreens/components/AdminArea/components/CacheBreakdown/cacheRows";
import type { CacheBreakdownProps } from "@ValenceScreens/components/AdminArea/components/CacheBreakdown/CacheBreakdown.types";
import { t } from "@ValenceI18n/t";

const COLOURS = [
  "var(--color-accent)",
  "var(--color-success)",
  "var(--color-highlight)",
  "var(--color-busy)",
  "var(--color-error)",
] as const;

/**
 * What Valence itself is keeping on the disk: the total first, then a kind at a time — preview
 * clips, scrub thumbnails, artwork, the pages of books, and what is being written for sessions
 * running now — drawn as one bar divided between them, with each kind listed beneath it in its
 * colour, with its size and its share of the total. Pointing at a kind in the list or the bar lights
 * it in both. The library's own files are set apart
 * at the foot, since they dwarf everything else and the useful question is how much Valence has
 * added to what was already there. While downloads are coming, the foot also estimates how large
 * they all are, with a bar drawn the way the one above it is, filling as they arrive, and how much
 * is left and how much has come beneath it.
 *
 * @param cache - What the monitor found on disk, or null while it is still counting.
 * @param artwork - How much artwork has been fetched and kept.
 * @param bookPages - How much the kept pages of books hold.
 * @param liveSessions - How many sessions are writing at the moment.
 * @param library - How much the library itself holds, where that has been worked out.
 * @param incoming - The downloads still coming, where the queue has been read.
 */
const CacheBreakdown = ({
  cache,
  artwork,
  bookPages = null,
  liveSessions,
  library,
  incoming = null,
}: CacheBreakdownProps) => {
  const rows = cacheRows(cache, artwork, liveSessions, library, bookPages);
  const kept = rows.filter((row) => row.isLibrary !== true);
  const keptBytes = kept.reduce((sum, row) => sum + (row.bytes ?? 0), 0);
  const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });
  const colourOf = (index: number) => COLOURS[index % COLOURS.length] ?? COLOURS[0];

  return (
    <div className="flex h-full flex-col gap-5">
      <ShareBar
        label={t("screens.adminArea.cacheBreakdown.howItSplits")}
        headline={{
          value: formatBytes(keptBytes),
          caption: t("screens.adminArea.cacheBreakdown.keptByValence"),
        }}
        format={(amount) => formatBytes(amount)}
        about={(share) => percent.format(share)}
        parts={kept.map((row, index) => ({
          label: row.label,
          amount: row.bytes ?? 0,
          colour: colourOf(index),
          about:
            row.bytes === null
              ? row.value
              : row.hint === undefined
                ? row.detail
                : `${row.detail} · ${row.hint}`,
        }))}
      />

      {incoming === null || incoming.count === 0 ? null : (
        <Progress
          label={t("screens.adminArea.cacheBreakdown.estimatedSizeOfDownloads")}
          value={incoming.doneBytes}
          max={Math.max(incoming.totalBytes, 1)}
          showLabel
          showValue
          full
          thin
          detail={[
            formatBytes(incoming.totalBytes),
            t("screens.adminArea.cacheBreakdown.stillToDownload", {
              left: formatBytes(incoming.totalBytes - incoming.doneBytes),
              count: incoming.count,
            }),
            ...(incoming.unsizedCount === 0
              ? []
              : [
                  t("screens.adminArea.cacheBreakdown.withoutASizeYet", {
                    count: incoming.unsizedCount,
                  }),
                ]),
          ].join(" · ")}
          className="border-t border-line pt-4"
        />
      )}
    </div>
  );
};

CacheBreakdown.displayName = "CacheBreakdown";

export { CacheBreakdown };
