'use client';

import { useId } from 'react';
import { formatShare } from '@ValenceMetrics/format/formatShare';
import { shadeAt } from '@ValenceMetrics/components/ShareCard/shadeAt';
import type { ShareCardProps } from './ShareCard.types';

/**
 * One question about the servers that report, such as which database they run on, on a plain
 * rounded surface with no frame. Where each server gives one answer, the largest share leads in
 * large type over a single bar split into every answer's share and a legend beneath; where a
 * server can give several, each answer has its own thin bar with its share beside it.
 *
 * @param title - The question.
 * @param rows - The answers, in the order to list them.
 * @param isExclusive - Whether each server gives one answer, so the shares make up the whole.
 * @param note - A line beneath the list, such as why the shares add up to more than the whole.
 */
const ShareCard = ({ title, rows, isExclusive = true, note }: ShareCardProps) => {
  const titleId = useId();
  const top = rows[0];

  return (
    <section
      aria-labelledby={titleId}
      className="flex h-full flex-col gap-5 rounded-xl bg-[var(--home-card)] p-5 sm:p-6"
    >
      <h3 id={titleId} className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-text">
        {title}
      </h3>

      {top === undefined ? (
        <p className="text-sm text-text-muted">Not enough servers to show yet.</p>
      ) : isExclusive ? (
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
                style={{ width: `${(row.share * 100).toString()}%` }}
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
      ) : (
        <ul aria-label={title} className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-col gap-1.5 text-sm">
              <span className="flex items-baseline gap-3">
                <span className="min-w-0 flex-1 truncate text-text">{row.label}</span>
                <span className="tabular-nums text-text-muted">{formatShare(row.share)}</span>
              </span>
              <span
                aria-hidden
                className="h-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--color-text)_8%,transparent)]"
              >
                <span
                  className="block h-full rounded-full bg-accent"
                  style={{ width: `${(Math.min(1, row.share) * 100).toString()}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}

      {note === undefined ? null : <p className="mt-auto text-xs text-text-muted">{note}</p>}
    </section>
  );
};

ShareCard.displayName = 'ShareCard';

export { ShareCard };
