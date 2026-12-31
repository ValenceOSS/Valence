import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { FeedRowProps } from "@ValenceLabs/core/components/FeedRow/FeedRow.types";

/** One thing in a feed, such as a notification, pressed as a whole: a picture, its title with when it came, a line or two more, and a dot while it is unread. */
const FeedRow = ({
  title,
  detail,
  when,
  media,
  unread = false,
  unreadLabel,
  onPress,
}: FeedRowProps) => (
  <Button
    variant="ghost"
    morph={false}
    tooltip={false}
    className="v-feed-row h-auto w-full items-start justify-start gap-3 rounded-[calc(14px*var(--round))] px-2.5 py-2.5 text-start font-[inherit] whitespace-normal"
    data-unread={unread ? "" : undefined}
    onClick={onPress}
  >
    {media === undefined ? null : <span className="flex shrink-0">{media}</span>}
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="flex items-baseline gap-2">
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[15px] leading-snug",
            unread ? "font-medium text-text" : "text-muted",
          )}
        >
          {title}
        </span>
        {when === undefined ? null : (
          <span className="shrink-0 text-xs text-muted tabular-nums">{when}</span>
        )}
        {unread ? (
          <span className="size-2 shrink-0 self-center rounded-full bg-accent">
            {unreadLabel === undefined ? null : <span className="sr-only">{unreadLabel}</span>}
          </span>
        ) : null}
      </span>
      {detail === undefined ? null : (
        <span className="line-clamp-2 text-[13px] leading-snug text-muted">{detail}</span>
      )}
    </span>
  </Button>
);
FeedRow.displayName = "FeedRow";

export { FeedRow };
