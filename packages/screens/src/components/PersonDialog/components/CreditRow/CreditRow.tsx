import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { describeCredit } from "@ValenceClient/people/describeCredit";
import { IN_LIBRARY_BADGE } from "@ValenceScreens/library/IN_LIBRARY_BADGE";
import type { CreditRowProps } from "@ValenceScreens/components/PersonDialog/components/CreditRow/CreditRow.types";

/**
 * One title somebody was in, on their timeline: its poster, its name and the part they played,
 * whether the library has it and the year it came out, opening it when it can be opened.
 *
 * @param credit - The title and the part played in it.
 * @param onSelect - Opens the title; left out, the row cannot be pressed.
 */
const CreditRow = ({ credit, onSelect }: CreditRowProps) => {
  const isHeld = credit.standing.status === "library";
  const says = describeCredit(credit);

  return (
    <div className="relative flex items-center gap-3.5 py-2.5">
      {onSelect === undefined ? null : (
        <Button
          variant="plain"
          morph={false}
          tooltip={false}
          aria-label={credit.title}
          onClick={onSelect}
          className="absolute inset-0 rounded-[calc(20px*var(--round))]"
        />
      )}

      <span className="pointer-events-none relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-[calc(8px*var(--round))] bg-wash ring-1 ring-border">
        {credit.posterUrl === null ? null : (
          <img
            src={credit.posterUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        )}
      </span>

      <span className="pointer-events-none flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-text">{credit.title}</span>
        {says === undefined ? null : <span className="truncate text-xs text-muted">{says}</span>}
      </span>

      <span className="pointer-events-none flex shrink-0 items-center gap-3">
        {isHeld ? (
          <Badge tone={IN_LIBRARY_BADGE.tone} size="sm" soft>
            {IN_LIBRARY_BADGE.label}
          </Badge>
        ) : null}
        {credit.year === null ? null : (
          <span className="w-10 text-end text-sm text-muted tabular-nums">{credit.year}</span>
        )}
      </span>
    </div>
  );
};

CreditRow.displayName = "CreditRow";

export { CreditRow };
