import { Separator as BaseSeparator } from "@base-ui/react/separator";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { SeparatorProps } from "@ValenceLabs/core/components/Separator/Separator.types";
import { separatorLineStyles } from "@ValenceLabs/core/components/Separator/separatorLineStyles";
import { separatorStyles } from "@ValenceLabs/core/components/Separator/separatorStyles";

/** A hairline between things that belong apart: across a menu, a list or a page, or upright between tools in a bar, with a word such as "or" set into its middle when it is given one. */
const Separator = ({
  orientation = "horizontal",
  look = "line",
  inset = "none",
  label,
  className,
}: SeparatorProps) => {
  if (label !== undefined && orientation === "horizontal") {
    return (
      <div
        className={cn(separatorStyles({ orientation: "labelled", look, inset }), className)}
        data-labelled=""
        data-look={look}
        data-inset={inset}
      >
        <BaseSeparator className={cn(separatorLineStyles({ look }))} orientation="horizontal" />
        <span className="flex-none">{label}</span>
        <BaseSeparator className={cn(separatorLineStyles({ look }))} orientation="horizontal" />
      </div>
    );
  }
  return (
    <BaseSeparator
      className={cn(separatorStyles({ orientation, look, inset }), className)}
      orientation={orientation}
      data-look={look}
      data-inset={inset}
    />
  );
};
Separator.displayName = "Separator";

export { Separator };
