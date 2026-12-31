import { Fragment } from "react";
import type { SpacedTimeProps } from "@ValenceUI/SpacedTime.types";

/**
 * A length of time such as 3:43:52, with a little room either side of each colon, so the hours,
 * minutes and seconds still read apart in small, quiet type seen from across a room.
 *
 * @param time - The time as written, its parts parted by colons.
 */
const SpacedTime = ({ time }: SpacedTimeProps) => (
  <span className="tabular-nums">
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
