import { motion, useReducedMotionConfig } from "motion/react";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import type { ProblemCardProps } from "@ValenceScreens/components/ProblemCard/ProblemCard.types";

/**
 * A page that could not be shown, said in the middle of the screen as one card: what went wrong in
 * a line, why in a sentence, what the page itself said where it said anything, and the ways on from
 * here. Every way a page can fail is drawn the same, so a missing page and a broken one read as two
 * of a kind.
 *
 * @param icon - A mark for the kind of problem.
 * @param headline - What went wrong, in a few words.
 * @param reason - Why, and what can be done about it.
 * @param said - What the page itself reported, shown as it was said, where it said anything.
 * @param actions - The ways on from here.
 */
const ProblemCard = ({ icon, headline, reason, said, actions }: ProblemCardProps) => {
  const prefersReducedMotion = useReducedMotionConfig();

  return (
    <main
      role="alert"
      className="flex min-h-[calc(100dvh-var(--valence-window-bar))] items-center justify-center px-5 py-10"
    >
      <motion.div
        variants={revealVariants(prefersReducedMotion)}
        initial="hidden"
        animate="shown"
        transition={revealTransition(prefersReducedMotion)}
        className="w-full max-w-md"
      >
        <Card look="raised" padding="none">
          <div className="flex flex-col items-center gap-4 px-6 pb-6 pt-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-[calc(14px*var(--round))] bg-wash text-text">
              <Icon of={icon} size={22} />
            </span>

            <div className="flex flex-col gap-1.5">
              <h1 className="text-xl font-semibold tracking-tight text-text">{headline}</h1>
              <p className="font-body text-sm leading-relaxed text-muted">{reason}</p>
            </div>

            {said === undefined || said === null || said === "" ? null : (
              <pre className="w-full max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-[calc(10px*var(--round))] border border-line bg-wash px-3 py-2.5 text-start font-mono text-xs leading-relaxed text-muted">
                {said}
              </pre>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 px-3 py-3 sm:flex-row sm:justify-center">
            {actions}
          </div>
        </Card>
      </motion.div>
    </main>
  );
};

ProblemCard.displayName = "ProblemCard";

export { ProblemCard };
