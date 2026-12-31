import { cn } from "@ValenceLabs/core/functions/cn";
import type { FormattedNumberProps } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber.types";

/** A number written the way the reader's language writes them, in figures that all stand the same width so a changing count does not shuffle what is beside it. */
const FormattedNumber = ({ value, format, prefix, suffix, className }: FormattedNumberProps) => (
  <span className={cn("tabular-nums", className)}>
    {`${prefix ?? ""}${new Intl.NumberFormat(undefined, format).format(value)}${suffix ?? ""}`}
  </span>
);
FormattedNumber.displayName = "FormattedNumber";

export { FormattedNumber };
