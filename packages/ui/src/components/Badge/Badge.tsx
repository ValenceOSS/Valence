import { cn } from "@ValenceUI/cn";
import {
  CircleCheck as CircleCheckIcon,
  CircleMinus as CircleMinusIcon,
  CircleX as CircleXIcon,
  Clock as ClockIcon,
  TriangleAlert as TriangleAlertIcon,
} from "@keyline-icons/react/fill";
import { Icon } from "@ValenceUI/Icon";
import type { IconGlyph } from "@ValenceUI/Icon.types";
import { Spinner } from "@ValenceUI/Spinner";
import { tintOf } from "@ValenceUI/tintOf";
import type { BadgeProps, BadgeSize, BadgeTone } from "@ValenceUI/Badge.types";
import { t } from "@ValenceI18n/t";

const BADGE_TINT = 0.18;

const TONE_CLASSES: Record<BadgeTone, string> = {
  quiet: "bg-[var(--surface-hover)] text-text-muted",
  ended: "bg-[var(--surface-hover)] text-text-muted",
  accent: "bg-accent/15 text-accent",
  success: "bg-success/15 text-success",
  highlight: "bg-highlight/15 text-highlight",
  solid: "bg-overlay text-on-scrim",
  bright: "bg-text text-surface",
  busy: "bg-busy/15 text-busy",
  waiting: "bg-busy/15 text-busy",
  warning: "bg-highlight/15 text-highlight",
  danger: "bg-danger/15 text-danger",
  outline: "border border-current/60 bg-transparent text-current",
};

const TONE_ICONS: Partial<Record<BadgeTone, IconGlyph>> = {
  success: CircleCheckIcon,
  ended: CircleMinusIcon,
  waiting: ClockIcon,
  warning: TriangleAlertIcon,
  danger: CircleXIcon,
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "h-6 gap-1 px-2 text-xs",
  md: "h-7 gap-1.5 px-2.5 text-[0.8125rem]",
  count: "h-4 min-w-4 gap-1 rounded-full px-1.5 text-[0.625rem]",
  tally: "h-5 min-w-5 gap-1 rounded-full px-1.5 text-xs font-semibold",
};

/**
 * States one small fact beside the thing it is about — a count, a status, a format. Sized to sit
 * inline without disturbing the line it is on, and toned so that the ordinary case is quiet and
 * only a warning or a failure asks for attention.
 *
 * A status says itself twice: in its colour, and in a solid mark after its words — a tick for done,
 * a clock for waiting, a cross for failed — so it still reads for somebody who does not see the
 * colour. Whatever is in progress carries a spinner instead, its words shimmering, so a status that is
 * still changing does not read the same as one that has settled.
 *
 * @param children - The fact, in as few words as it can be said.
 * @param tone - How much attention it should draw, defaulting to none.
 * @param colour - A colour of its own, for a badge whose colour is the thing it says, such as a role
 *   somebody chose one for. It replaces the tone, tinted the way every tone is: a wash of the colour
 *   behind words in it.
 * @param icon - A mark of its own after the words, in place of the one its tone carries.
 * @param size - Whether it sits inline with text, stands slightly apart, is a count pinned to the
 *   corner of an icon, or is a count beside a control's label, round while it is one digit.
 * @param className - Extra classes for the caller's own layout.
 */
const Badge = ({
  children,
  tone = "quiet",
  colour = null,
  icon,
  size = "sm",
  className,
}: BadgeProps) => {
  const mark = icon ?? (colour === null ? TONE_ICONS[tone] : undefined);
  const words =
    size === "count" || size === "tally" ? "block [text-box:trim-both_cap_alphabetic]" : undefined;

  return (
    <span
      {...(colour === null
        ? {}
        : {
            style: {
              backgroundColor: tintOf(colour, BADGE_TINT),
              color: colour,
            },
          })}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-md font-medium",
        "leading-none whitespace-nowrap",
        colour === null ? TONE_CLASSES[tone] : "",
        SIZE_CLASSES[size],
        size === "count" && (mark !== undefined || tone === "busy") && "pe-0.5",
        className,
      )}
    >
      {colour === null && tone === "busy" ? (
        <span className={cn("valence-shimmer-text", words)}>{children}</span>
      ) : words === undefined ? (
        children
      ) : (
        <span className={words}>{children}</span>
      )}
      {colour === null && tone === "busy" ? (
        <Spinner size="xs" label={t("common.inProgress")} />
      ) : mark === undefined ? null : (
        <Icon of={mark} size={size === "count" ? 11 : size === "sm" ? 13 : 14} />
      )}
    </span>
  );
};

Badge.displayName = "Badge";

export { Badge };
