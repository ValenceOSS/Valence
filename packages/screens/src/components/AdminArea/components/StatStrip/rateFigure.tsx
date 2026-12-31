import { FormattedBytes } from "@ValenceScreens/components/FormattedBytes/FormattedBytes";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { sizeOfBytes } from "@ValenceCore/functions/sizeOfBytes";
import type { Stat } from "@ValenceScreens/components/AdminArea/components/StatStrip/StatStrip.types";

/**
 * A network figure for the stat strip: what is coming in, told large with its unit beside it, and
 * what is going out written small beneath.
 *
 * @param down - Bytes a second coming in.
 * @param up - Bytes a second going out, where known.
 */
const rateFigure = (down: number, up: number | null): Pick<Stat, "value" | "unit" | "detail"> => {
  const { value, unit, decimals } = sizeOfBytes(down);

  return {
    value: (
      <FormattedNumber
        value={value}
        prefix="↓ "
        format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
      />
    ),
    unit: `${unit}/s`,
    ...(up === null ? {} : { detail: <FormattedBytes bytes={up} prefix="↑ " suffix="/s" /> }),
  };
};

export { rateFigure };
