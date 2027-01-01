"use client";

import { useId, useState } from "react";
import { ChevronDown as ChevronDownIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { TooltipGroup } from "@ValenceLabs/core/components/TooltipGroup/TooltipGroup";
import { InfoHint } from "@ValenceMetrics/components/InfoHint/InfoHint";
import { formatShare } from "@ValenceMetrics/format/formatShare";
import { cn } from "@ValenceLabs/core/functions/cn";
import { shadeAt } from "@ValenceMetrics/components/ShareCard/shadeAt";
import type { ShareCardProps } from "@ValenceMetrics/components/ShareCard/ShareCard.types";

/**
 * One question about the servers that report, such as which system they run on, on a plain
 * rounded surface with no frame: the largest share leads in large type over a single bar split
 * between the answers, largest first, and a legend beneath in the order given. An answer has the
 * same colour in both, and the bar names each one to the pointer resting on it. Where a server can
 * give several answers the shares add up to more than the whole, so the bar splits them in
 * proportion while the legend keeps each one's own share. On a phone, where the cards stand in one
 * long column, the legend is folded away until the card is tapped.
 *
 * @param title - The question.
 * @param rows - The answers, in the order to list them.
 * @param note - An explanation behind a mark beside the title, such as why the shares add up to more
 *   than the whole.
 * @param emptyMessage - What it says where there is nothing to show.
 */
const ShareCard = ({
  title,
  rows,
  note,
  emptyMessage = "Not enough servers to show yet.",
}: ShareCardProps) => {
  const titleId = useId();
  const legendId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const ranked = rows.toSorted((one, other) => other.share - one.share);
  const top = ranked[0];
  const whole = Math.max(
    1,
    rows.reduce((sum, row) => sum + row.share, 0),
  );

  return (
    <section
      aria-labelledby={titleId}
      className="relative flex h-full flex-col gap-5 rounded-xl bg-[var(--home-card)] p-5 max-md:gap-3.5 sm:p-6"
    >
      <div className="flex items-center gap-1">
        <h3 id={titleId} className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-text">
          {title}
        </h3>
        {note === undefined ? null : <InfoHint>{note}</InfoHint>}
        {top === undefined ? null : (
          <Button
            variant="ghost"
            size="xs"
            shape="pill"
            icon={ChevronDownIcon}
            label={`${title}: every answer`}
            tooltip={false}
            aria-expanded={isOpen}
            aria-controls={legendId}
            className={cn(
              "static! transform-none! [scale:none]! -my-1.5 -me-1.5 ms-auto shrink-0 text-text-muted after:absolute after:inset-0 after:z-[1] after:rounded-xl md:hidden [&_svg]:transition-transform [&_svg]:duration-300 motion-reduce:[&_svg]:transition-none",
              isOpen && "[&_svg]:rotate-180",
            )}
            onClick={() => {
              setIsOpen((wasOpen) => !wasOpen);
            }}
          />
        )}
      </div>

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

          <TooltipGroup delay={0}>
            <div aria-hidden className="flex h-2.5 gap-0.5">
              {ranked.map((row, at) => (
                <Tooltip key={row.id} label={`${row.label}: ${formatShare(row.share)}`}>
                  <span
                    className={`relative h-full min-w-0.5 before:absolute before:-inset-x-px before:-inset-y-2 first:rounded-l-full last:rounded-r-full ${shadeAt(at)}`}
                    style={{ width: `${((row.share / whole) * 100).toString()}%` }}
                  />
                </Tooltip>
              ))}
            </div>
          </TooltipGroup>

          <div
            id={legendId}
            className={cn(
              "grid transition-[grid-template-rows,margin-top,visibility] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
              !isOpen && "max-md:invisible max-md:-mt-3.5 max-md:grid-rows-[0fr]",
            )}
          >
            <ul aria-label={title} className="flex min-h-0 flex-col gap-2 overflow-hidden">
              {rows.map((row) => (
                <li key={row.id} className="flex items-center gap-2.5 text-sm">
                  <span
                    aria-hidden
                    className={`size-2 shrink-0 rounded-full ${shadeAt(ranked.indexOf(row))}`}
                  />
                  <span className="min-w-0 flex-1 truncate text-text">{row.label}</span>
                  <span className="tabular-nums text-text-muted">{formatShare(row.share)}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
};

ShareCard.displayName = "ShareCard";

export { ShareCard };
