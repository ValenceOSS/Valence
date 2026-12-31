import type { SpinnerProps } from "@ValenceLabs/core/components/Spinner/Spinner.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Spinner/spinner.css";
import { spinnerArcStyles } from "@ValenceLabs/core/components/Spinner/spinnerArcStyles";
import { spinnerGlyphStyles } from "@ValenceLabs/core/components/Spinner/spinnerGlyphStyles";
import { spinnerStyles } from "@ValenceLabs/core/components/Spinner/spinnerStyles";
import { spinnerTurnStyles } from "@ValenceLabs/core/components/Spinner/spinnerTurnStyles";

const CHECK = "M7.5 12.25 10.5 15.25 16.75 8.75";
const CROSS = "M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5";
const MINUS = "M8 12h8";

/** Shows that something is happening, filling round as it goes where that's known, and settles into a tick, a cross or a dash when it ends. */
const Spinner = ({
  label,
  size = "md",
  status = "running",
  progress,
  center,
  className,
}: SpinnerProps) => {
  const known = status === "running" && progress !== undefined && Number.isFinite(progress);
  const amount = known ? Math.min(1, Math.max(0, progress)) : undefined;
  const ended = status === "done" || status === "failed" || status === "cancelled";
  const motion = known
    ? "known"
    : status === "pending"
      ? "pending"
      : status === "running"
        ? "spinning"
        : "still";
  const shape = known ? "known" : status === "pending" ? "dotted" : ended ? "closed" : "open";
  const ring = (
    <span
      className={cn(spinnerStyles({ size, status }), className)}
      data-size={size}
      data-status={status}
      data-known={known ? "" : undefined}
      role={known ? "progressbar" : "status"}
      aria-label={label}
      aria-valuemin={known ? 0 : undefined}
      aria-valuemax={known ? 100 : undefined}
      aria-valuenow={amount === undefined ? undefined : Math.round(amount * 100)}
      ref={(el) => {
        if (el !== null) el.style.setProperty("--amount", String(amount ?? 0));
      }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={cn(
          "size-full overflow-visible fill-none stroke-current stroke-[2.25] [stroke-linecap:round] [stroke-linejoin:round]",
          size === "xs" && "stroke-[2.75]",
        )}
      >
        <circle
          className={cn(
            "opacity-0 transition-opacity duration-300 ease-[ease]",
            known && "opacity-[0.18]",
          )}
          cx="12"
          cy="12"
          r="10"
        />
        <g className={spinnerTurnStyles({ motion })}>
          <circle className={spinnerArcStyles({ shape })} cx="12" cy="12" r="10" pathLength="1" />
        </g>
        <path
          className={spinnerGlyphStyles({ shown: status === "done" })}
          data-glyph="done"
          d={CHECK}
          pathLength="1"
        />
        <path
          className={spinnerGlyphStyles({ shown: status === "failed" })}
          data-glyph="failed"
          d={CROSS}
          pathLength="1"
        />
        <path
          className={spinnerGlyphStyles({ shown: status === "cancelled" })}
          data-glyph="cancelled"
          d={MINUS}
          pathLength="1"
        />
      </svg>
    </span>
  );
  return center === undefined ? (
    ring
  ) : (
    <div
      className={cn(
        "flex size-full min-h-16 items-center justify-center p-6",
        center === "page" && "min-h-[calc(100svh-12rem)]",
      )}
      data-center={center}
    >
      {ring}
    </div>
  );
};
Spinner.displayName = "Spinner";

export { Spinner };
