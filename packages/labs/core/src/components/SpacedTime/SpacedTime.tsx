import { Fragment } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { SpacedTimeProps } from "@ValenceLabs/core/components/SpacedTime/SpacedTime.types";

/**
 * A length of time such as 3:43:52, in figures of one width, with a little room either side of each
 * colon so the hours, minutes and seconds still read apart in small, quiet type.
 *
 * @param time - The time as written, its parts parted by colons.
 */
const SpacedTime = ({ time, className }: SpacedTimeProps) => (
  <span className={cn("tabular-nums", className)}>
    {time.split(":").map((part, at) => (
      <Fragment key={at}>
        {at === 0 ? null : <span className="mx-[0.12em]">:</span>}
        {part}
      </Fragment>
    ))}
  </span>
);
SpacedTime.displayName = "SpacedTime";

export { SpacedTime };
