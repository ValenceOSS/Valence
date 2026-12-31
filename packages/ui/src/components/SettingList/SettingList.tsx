import { cn } from "@ValenceUI/cn";
import type { SettingListProps } from "@ValenceUI/SettingList.types";

/**
 * Stacks settings with a hairline between them and nothing around them, so a panel of settings
 * reads as one continuous thing rather than a column of separate cards. The line is drawn between
 * rows rather than under each one, which is why this exists instead of each row carrying its own
 * border and the last one having to take it off again.
 *
 * @param children - The rows.
 * @param isInset - Whether the rows are held in from the sides, for a list that runs to the edges
 *   of a flush card rather than sitting in a card's own padding. There the first and last rows keep
 *   their own space above and below too, since no padding round the list gives it them.
 * @param className - Extra classes for the caller's own layout.
 */
const SettingList = ({ children, isInset = false, className }: SettingListProps) => (
  <div
    data-slot="setting-list"
    className={cn(
      "flex flex-col divide-y divide-[var(--surface-line)]",
      "[&>[data-marked]]:border-transparent",
      isInset
        ? "[&>*]:px-5"
        : "[&>*:first-child:not([data-marked])]:pt-0 [&>*:last-child:not([data-marked])]:pb-0",
      className,
    )}
  >
    {children}
  </div>
);

SettingList.displayName = "SettingList";

export { SettingList };
