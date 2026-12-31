import type { StoredGuideOffset } from "@ValenceServer/live/LiveTvStore";
import { guideOffsetKeyOf } from "@ValenceServer/live/guideOffsetKeyOf";

/**
 * How many minutes a channel's guide is moved by to line up with what is on: its own correction
 * where it has one, else that of the guide it reads, else that of its source, else none.
 *
 * @param channel - The channel.
 * @param offsets - Every correction kept.
 * @returns The minutes to add to each programme's times, which may be fewer than none.
 */
const guideOffsetOf = (
  channel: { id: string; sourceId: string; guideId: string | null },
  offsets: readonly StoredGuideOffset[],
): number => {
  const minutesOf = (scope: StoredGuideOffset["scope"]) => {
    const key = guideOffsetKeyOf(channel, scope);

    return key === null
      ? undefined
      : offsets.find((offset) => offset.scope === scope && offset.key === key)?.minutes;
  };

  return minutesOf("channel") ?? minutesOf("guide") ?? minutesOf("source") ?? 0;
};

export { guideOffsetOf };
