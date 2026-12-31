"use client";

import { useId } from "react";
import { formatShare } from "@ValenceMetrics/format/formatShare";
import { shadeAt } from "@ValenceMetrics/components/ShareCard/shadeAt";
import type { ShareCardProps } from "@ValenceMetrics/components/ShareCard/ShareCard.types";

/**
 * One question about the servers that report, such as which database they run on, on a plain
 * rounded surface with no frame: the largest share leads in large type over a single bar split
 * between the answers and a legend beneath. Where a server can give several answers the shares add
 * up to more than the whole, so the bar splits them in proportion while the legend keeps each one's
 * own share.
 *
 * @param title - The question.
 * @param rows - The answers, in the order to list them.
 * @param note - A line beneath the list, such as why the shares add up to more than the whole.
 * @param emptyMessage - What it says where there is nothing to show.
 */
const ShareCard = ({
  title,
  rows,
  note,
  emptyMessage = "Not enough servers to show yet.",
}: ShareCardProps) => {
  const titleId = useId();
  const top = rows[0];
  const whole = Math.max(
    1,
    rows.reduce((sum, row) => sum + row.share, 0),
  );

  return (
    <section
      aria-labelledby={titleId}
      className="flex h-full flex-col gap-5 rounded-xl bg-[var(--home-card)] p-5 sm:p-6"
    >
      <h3 id={titleId} className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-text">
        {title}
      </h3>

      {top === undefined ? (
        <p className="text-sm text-text-muted">{emptyMessage}</p>
      ) : (
        <>
          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums tracking-[-0.03em] text-text">
              {formatShare(top.share)}
            </span>
            <span className="truncate text-sm text-text-muted">{top.label}</span>
          </p>

          <div aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            {rows.map((row, at) => (
              <span
                key={row.id}
                className={`h-full min-w-0.5 ${shadeAt(at)}`}
                style={{ width: `${((row.share / whole) * 100).toString()}%` }}
              />
            ))}
          </div>

          <ul aria-label={title} className="flex flex-col gap-2">
            {rows.map((row, at) => (
              <li key={row.id} className="flex items-center gap-2.5 text-sm">
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${shadeAt(at)}`} />
                <span className="min-w-0 flex-1 truncate text-text">{row.label}</span>
                <span className="tabular-nums text-text-muted">{formatShare(row.share)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {note === undefined ? null : <p className="mt-auto text-xs text-text-muted">{note}</p>}
    </section>
  );
};

ShareCard.displayName = "ShareCard";

export { ShareCard };
