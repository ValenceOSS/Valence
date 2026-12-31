import { Button } from "@ValenceLabs/core/components/Button/Button";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { BarListProps } from "@ValenceScreens/components/BarList/BarList.types";

/**
 * A ranked list where each row has a slim bar under it, as long as its share of the biggest, and
 * its figure at the end, so which comes first and by how much is read at a glance.
 *
 * @param items - The rows, in the order to show them.
 * @param label - What the list is, for somebody who cannot see it.
 * @param heading - What the rows are, above them.
 * @param valueHeading - What the figures are, above them.
 * @param emptyMessage - What to say when there are no rows.
 * @param figureOf - How to write a row's figure, where a plain number is not right.
 * @param chosen - The rows picked out.
 * @param onChoose - Told which row was pressed, making each row a button.
 * @param className - Extra classes for the caller's own layout.
 */
const BarList = ({
  items,
  label,
  heading,
  valueHeading,
  emptyMessage,
  figureOf,
  chosen,
  onChoose,
  className,
}: BarListProps) => {
  const biggest = Math.max(1, ...items.map((item) => item.value));

  return (
    <div className={cn("flex min-h-0 flex-col gap-1", className)}>
      <div className="flex items-center justify-between px-2 text-[11px] font-medium text-muted">
        <span>{heading}</span>
        <span>{valueHeading}</span>
      </div>

      {items.length === 0 ? (
        <p className="px-2 py-3 text-xs text-muted">{emptyMessage}</p>
      ) : (
        <ScrollArea label={label} className="min-h-0">
          <ul aria-label={label} className="flex flex-col gap-0.5">
            {items.map((item) => {
              const isChosen = chosen?.has(item.id) === true;
              const row = (
                <span className="flex w-full flex-col gap-1.5 text-start">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="flex min-w-0 flex-col">
                      <span className={cn("truncate", isChosen && "font-semibold")}>
                        {item.label}
                      </span>
                      {item.detail === undefined ? null : (
                        <span className="truncate text-[11px] text-muted">{item.detail}</span>
                      )}
                    </span>
                    <span className="text-muted tabular-nums">
                      {figureOf === undefined ? (
                        <FormattedNumber value={item.value} />
                      ) : (
                        figureOf(item)
                      )}
                    </span>
                  </span>

                  <Progress
                    label={item.label}
                    value={item.value}
                    max={biggest}
                    tone={isChosen || onChoose === undefined ? "primary" : "quiet"}
                    full
                    thin
                  />
                </span>
              );

              return (
                <li key={item.id}>
                  {onChoose === undefined ? (
                    <span className="flex px-2 py-1.5 text-sm">{row}</span>
                  ) : (
                    <Button
                      variant="plain"
                      morph={false}
                      tooltip={false}
                      pressed={isChosen}
                      className="flex w-full px-2 py-1.5 text-sm [&>.v-btn-text]:contents"
                      onClick={() => {
                        onChoose(item.id);
                      }}
                    >
                      {row}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      )}
    </div>
  );
};

BarList.displayName = "BarList";

export { BarList };
