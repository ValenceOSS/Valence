import {
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  Info,
  TriangleAlert,
} from "@keyline-icons/react/fill";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { cn } from "@ValenceLabs/core/functions/cn";
import { badgeStyles } from "@ValenceLabs/core/components/Badge/badgeStyles";
import type { BadgeProps, BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";
import "@ValenceLabs/core/components/Badge/badge.css";

const MARKS: Partial<Record<BadgeTone, Glyph>> = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
  info: Info,
  pending: Clock,
  ended: CircleMinus,
};

/** States one small fact beside what it's about, a status saying itself in both its colour and its mark, or only its mark when given a label instead of words; work under way shines unless told not to. */
const Badge = ({
  children,
  tone = "quiet",
  soft,
  colour,
  icon,
  label,
  size = "sm",
  workingLabel = "In progress",
  shine: shineProp,
  className,
}: BadgeProps) => {
  const custom = colour !== undefined;
  const shine = shineProp ?? (tone === "working" && !custom);
  const Mark = icon === null ? undefined : (icon ?? (custom ? undefined : MARKS[tone]));
  const working = tone === "working" && !custom;
  const markOnly = children === undefined || children === null;
  const isSoft = soft ?? custom;
  const dashed = tone === "dashed" && !custom;
  return (
    <span
      className={cn(
        badgeStyles({ tone: custom ? "custom" : tone, size }),
        isSoft &&
          !dashed &&
          "bg-[color-mix(in_oklab,var(--tone)_16%,transparent)] text-[color:var(--ink,var(--tone))]",
        markOnly && "rounded-[999px] p-0 [corner-shape:round]",
        markOnly && (size === "sm" ? "size-[18px]" : "size-5"),
        dashed && size === "md" && "[--h-badge:28px]",
        dashed && size === "tally" && "[--h-badge:20px]",
        dashed && size === "count" && "[--h-badge:16px]",
        shine && (isSoft ? "[--shine:var(--ink,var(--tone))]" : "[--shine:var(--on)]"),
        className,
      )}
      data-tone={custom ? "custom" : tone}
      data-size={size}
      data-soft={isSoft ? "" : undefined}
      data-mark-only={markOnly ? "" : undefined}
      data-shine={shine ? "" : undefined}
      ref={(el) => {
        if (el !== null && colour !== undefined) el.style.setProperty("--tone", colour);
      }}
      role={markOnly && label !== undefined ? "img" : undefined}
      aria-label={markOnly ? label : undefined}
      aria-hidden={markOnly && label === undefined ? true : undefined}
    >
      {tone === "dashed" && !custom ? (
        <svg
          className="pointer-events-none absolute inset-0 size-full overflow-visible [&_rect]:transition-[stroke] [&_rect]:duration-150 [&_rect]:ease-[ease] [&_rect]:h-[calc(100%-var(--sw))] [&_rect]:w-[calc(100%-var(--sw))] [&_rect]:fill-none [&_rect]:[rx:calc(var(--radius)-var(--sw)/2)] [&_rect]:[stroke-dasharray:calc(var(--sw)*2.4)_calc(var(--sw)*2)] [&_rect]:[stroke-width:var(--sw)] [&_rect]:[stroke:var(--dash)] [&_rect]:[x:calc(var(--sw)/2)] [&_rect]:[y:calc(var(--sw)/2)]"
          aria-hidden="true"
        >
          <rect />
        </svg>
      ) : null}
      {markOnly ? null : (
        <span
          className={cn(
            "block [text-box:trim-both_cap_alphabetic]",
            shine &&
              "-my-[3px] animate-[v-badge-shimmer_1.8s_linear_infinite] bg-[linear-gradient(90deg,var(--shine)_35%,color-mix(in_oklab,var(--shine)_35%,transparent)_50%,var(--shine)_65%)] bg-[length:250%_100%] bg-[position:0_0] bg-clip-text py-[3px] [-webkit-text-fill-color:transparent] motion-reduce:animate-none motion-reduce:[-webkit-text-fill-color:var(--shine)]",
          )}
        >
          {children}
        </span>
      )}
      {working ? (
        <Spinner
          className={cn(markOnly ? "m-0" : "[margin-right:-1px]", size === "md" && "[--size:13px]")}
          size="xs"
          label={markOnly ? (label ?? workingLabel) : workingLabel}
        />
      ) : Mark === undefined ? null : (
        <Mark
          className={cn(
            "v-badge-mark flex-none",
            size === "md" ? "size-3.5" : size === "count" ? "size-[11px]" : "size-[13px]",
            markOnly ? "m-0" : size === "count" ? "[margin-right:-3px]" : "[margin-right:-2px]",
          )}
          aria-hidden="true"
        />
      )}
    </span>
  );
};
Badge.displayName = "Badge";

export { Badge };
