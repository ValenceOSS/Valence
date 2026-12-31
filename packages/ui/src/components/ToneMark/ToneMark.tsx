import { Badge } from "@ValenceUI/Badge";
import { cn } from "@ValenceUI/cn";
import type { ToneMarkProps, ToneMarkSize } from "@ValenceUI/ToneMark.types";

const SIZE_CLASSES: Record<ToneMarkSize, string> = {
  sm: "size-[1.125rem]",
  md: "size-5",
};

/**
 * A status drawn as only its mark: the tick, clock, spinner, warning or cross a badge in the same
 * tone carries after its words, on a round wash of its colour, for where the words are said
 * elsewhere or would not fit.
 *
 * @param tone - Where the thing stands, as a badge's tone.
 * @param icon - A mark of its own, in place of the one its tone carries.
 * @param label - What it stands for, read out in its place; without one it is left unread, for
 *   where the words are beside it.
 * @param size - Whether it sits inline with small text or stands alone.
 * @param className - Extra classes for the caller's own layout.
 */
const ToneMark = ({ tone, icon, label, size = "sm", className }: ToneMarkProps) => (
  <span
    {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    className="inline-flex shrink-0"
  >
    <Badge
      size={size}
      tone={tone}
      {...(icon === undefined ? {} : { icon })}
      className={cn("gap-0 rounded-full px-0", SIZE_CLASSES[size], className)}
    >
      {null}
    </Badge>
  </span>
);

ToneMark.displayName = "ToneMark";

export { ToneMark };
