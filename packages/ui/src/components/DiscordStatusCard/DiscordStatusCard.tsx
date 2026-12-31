import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import type { Variants } from "motion/react";
import { AnimatedHeight } from "@ValenceUI/AnimatedHeight";
import { easeOut } from "@ValenceUI/animations/reveal";
import { cn } from "@ValenceUI/cn";
import { DISCORD_PICTURES } from "@ValenceUI/tokens/DISCORD_PICTURES";
import type { DiscordStatusCardProps } from "@ValenceUI/DiscordStatusCard.types";

const SHIFT = 24;

const SLIDING: Variants = {
  arriving: (direction: number) => ({ opacity: 0, x: direction * SHIFT, filter: "blur(4px)" }),
  settled: { opacity: 1, x: 0, filter: "blur(0px)" },
  leaving: (direction: number) => ({
    opacity: 0,
    x: direction * -SHIFT,
    filter: "blur(4px)",
    transition: { duration: 0.12, ease: easeOut },
  }),
};

const FADING: Variants = {
  arriving: { opacity: 0 },
  settled: { opacity: 1 },
  leaving: { opacity: 0 },
};

/**
 * A Discord status as Discord's profile card lays it out, on a card of its own: what it is doing
 * and in what over the top, then the large picture with the small badge over its corner, the two
 * lines beside it in bold and plain, the progress bar with the time either side beneath them, and
 * the buttons. When what it shows changes, the old status slides out to one side and the new one in
 * from the other as the card eases to its new height; only fades, for somebody who asked for less
 * movement.
 *
 * It draws what it is given and decides nothing. A picture named by its Rich Presence key, such as
 * `valence-desktop`, is drawn from the copy of that asset kept here; anything else is an address.
 * The buttons are drawn but do nothing, since this only shows what somebody else would see.
 *
 * @param heading - What the status is doing and in what, such as "Watching Valence".
 * @param details - The bold first line beside the picture.
 * @param state - The line beneath it.
 * @param largeImage - The large picture, as a Rich Presence key or an address.
 * @param largeImageLabel - What the large picture shows, for anybody who cannot see it.
 * @param smallImage - The badge over its corner, as a key or an address.
 * @param smallImageLabel - What the badge shows.
 * @param time - How far through it is, or how long it has been going.
 * @param buttons - The labels of the buttons beneath.
 * @param direction - Which way a new status slides in from: 1 from the right, as when the next of a
 *   row of choices is picked, -1 from the left.
 * @param className - Extra classes for the caller's own layout.
 */
const DiscordStatusCard = ({
  heading,
  details,
  state,
  largeImage,
  largeImageLabel,
  smallImage,
  smallImageLabel,
  time,
  buttons = [],
  direction = 1,
  className,
}: DiscordStatusCardProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const shown = [heading, details, state ?? "", largeImage, smallImage ?? ""].join("\n");

  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--surface-line)] bg-surface p-4 shadow-sm",
        className,
      )}
    >
      <AnimatedHeight>
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={shown}
            className="flex flex-col gap-3"
            custom={direction}
            variants={prefersReducedMotion === true ? FADING : SLIDING}
            initial="arriving"
            animate="settled"
            exit="leaving"
            transition={{ duration: 0.22, ease: easeOut }}
          >
            <p className="text-xs font-semibold text-text-muted">{heading}</p>

            <div className="flex items-center gap-3.5">
              <div className="relative size-20 shrink-0">
                <img
                  src={DISCORD_PICTURES[largeImage] ?? largeImage}
                  alt={largeImageLabel}
                  className="size-20 rounded-lg bg-[var(--surface-hover)] object-cover"
                />

                {smallImage === undefined ? null : (
                  <img
                    src={DISCORD_PICTURES[smallImage] ?? smallImage}
                    alt={smallImageLabel ?? ""}
                    className="absolute -bottom-1.5 -end-1.5 size-7 rounded-full border-[3px] border-surface bg-surface object-cover"
                  />
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-[0.9375rem] font-semibold leading-snug text-text">
                  {details}
                </p>
                {state === undefined ? null : (
                  <p className="truncate text-[0.8125rem] leading-snug text-text-muted">{state}</p>
                )}

                {time === undefined ? null : time.kind === "elapsed" ? (
                  <p className="mt-0.5 text-[0.8125rem] tabular-nums text-text-muted">
                    {time.elapsed}
                  </p>
                ) : (
                  <div className="mt-2 flex flex-col gap-1">
                    <span className="h-1 overflow-hidden rounded-full bg-track">
                      <span
                        className="block h-full rounded-full bg-text"
                        style={{
                          width: `${(Math.min(Math.max(time.fraction, 0), 1) * 100).toString()}%`,
                        }}
                      />
                    </span>
                    <span className="flex justify-between text-xs tabular-nums text-text-muted">
                      <span>{time.elapsed}</span>
                      <span>{time.total}</span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {buttons.length === 0 ? null : (
              <div className="flex flex-col gap-2">
                {buttons.map((label) => (
                  <span
                    key={label}
                    className="rounded-lg bg-[var(--surface-hover)] px-3 py-2 text-center text-sm font-medium text-text"
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </AnimatedHeight>
    </div>
  );
};

DiscordStatusCard.displayName = "DiscordStatusCard";

export { DiscordStatusCard };
