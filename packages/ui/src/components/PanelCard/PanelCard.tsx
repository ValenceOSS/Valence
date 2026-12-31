import { useId } from "react";
import { motion } from "motion/react";
import { fadeVariants, stillTransition } from "@ValenceUI/animations/reveal";
import { cn } from "@ValenceUI/cn";
import { FreshnessNote } from "@ValenceUI/FreshnessNote";
import type { PanelCardProps } from "@ValenceUI/PanelCard.types";

/**
 * One block of a panel — in the admin and account dialogs alike: a tinted shell carrying what the block is and what can be done to
 * it, and a panel set into the shell carrying the block itself — the same two layers the figures at
 * the top of the overview are drawn in, so every panel is built from one kind of piece.
 *
 * The heading and its controls live in the shell rather than on the panel, so the panel holds only
 * content and a table inside it can run to its edges.
 *
 * @param title - What the block is called, left out only for the first block under a page's own
 *   heading, which already names it; the shell still draws it as one piece without a heading.
 * @param actions - Controls for the whole block, set at the right of the shell. Draw them with
 *   PanelCardAction, which is transparent and small: they sit in a strip of heading, not on the page.
 * @param freshness - Whether what the block shows is being checked against the server, said beside
 *   the heading, for a block that opens on what it showed last time.
 * @param below - A row beneath the heading, such as the block's own tabs.
 * @param children - The block itself.
 * @param isFlush - Whether the content runs to the panel's edges, for a table or a list that
 *   brings its own inner spacing.
 * @param isHighlighted - Whether the block is ringed in the accent, to say it is the one that is new
 *   or needs looking at.
 * @param isCompact - Whether the heading is drawn smaller, for a block one of many in a tight grid,
 *   as the figures at the top of the overview are.
 * @param hasFace - Whether the block sits on one panel of its own, or brings several, each drawn
 *   with the card face, for content gathered into groups.
 * @param className - Extra classes for the caller's own layout.
 */
const PanelCard = ({
  title,
  actions,
  freshness,
  below,
  children,
  isFlush = false,
  isHighlighted = false,
  isCompact = false,
  hasFace = true,
  className,
}: PanelCardProps) => {
  const heading = useId();
  const hasHeader =
    title !== undefined || actions !== undefined || freshness !== undefined || below !== undefined;

  return (
    <motion.section
      {...(title === undefined ? {} : { "aria-labelledby": heading })}
      variants={fadeVariants}
      initial="hidden"
      animate="shown"
      transition={stillTransition}
      className={cn(
        "valence-card-shell group/card flex flex-col",
        isHighlighted && "ring-1 ring-accent/40",
        className,
      )}
    >
      {hasHeader ? (
        <header className={cn("flex flex-col gap-2 pb-1", isCompact ? "ps-2.5" : "ps-3")}>
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-2",
              isCompact ? "min-h-7" : "min-h-8",
            )}
          >
            <h3
              id={heading}
              className={cn(
                "min-w-0 flex-[1_1_auto] truncate font-medium text-[var(--card-title)]",
                isCompact ? "text-xs" : "text-[0.8125rem]",
              )}
            >
              {title}
            </h3>

            {freshness === undefined ? null : <FreshnessNote {...freshness} />}

            {actions === undefined ? null : (
              <div className="ms-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2 [--surface-hover:var(--card-face)] [--surface-line:var(--card-face-line)]">
                {actions}
              </div>
            )}
          </div>

          {below === undefined ? null : (
            <div className={isCompact ? "pe-2.5" : "pe-3"}>{below}</div>
          )}
        </header>
      ) : null}

      <div
        className={
          hasFace
            ? cn(
                "valence-card-face flex min-h-0 flex-1 flex-col overflow-clip",
                "ring-1 ring-transparent transition-[box-shadow] duration-[var(--duration-base)] ease-[var(--ease-out)]",
                "group-hover/card:shadow-[var(--shadow-lifted)] group-hover/card:ring-[var(--surface-divider)]",
                "motion-reduce:transition-none",
                isFlush ? "" : "p-4",
              )
            : "flex flex-1 flex-col gap-2"
        }
      >
        {children}
      </div>
    </motion.section>
  );
};

PanelCard.displayName = "PanelCard";

export { PanelCard };
