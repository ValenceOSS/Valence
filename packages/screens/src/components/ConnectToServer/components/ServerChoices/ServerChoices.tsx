import { motion, useReducedMotionConfig } from "motion/react";
import { ServerChoice } from "@ValenceScreens/components/ConnectToServer/components/ServerChoices/components/ServerChoice/ServerChoice";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import type { ServerChoicesProps } from "@ValenceScreens/components/ConnectToServer/components/ServerChoices/ServerChoices.types";

/**
 * A few servers to press instead of an address to type, under a word saying where they came from.
 *
 * Where they came from is the point of the heading: one found on this machine, one heard on the
 * network and one used last week are all offered the same way, but somebody choosing between two
 * that share a name wants to know which is which. Nothing is drawn where there is nothing to offer,
 * so an empty heading never sits above the box.
 *
 * @param title - Where these came from.
 * @param choices - What to offer, each with what to call it, where it helps where it is, its logo
 *   and the picture behind its sign-in screen.
 * @param onChoose - Told the address pressed.
 * @param isDisabled - Whether pressing is held off, while an address is already being tried.
 */
const ServerChoices = ({ title, choices, onChoose, isDisabled = false }: ServerChoicesProps) => {
  const prefersReducedMotion = useReducedMotionConfig();

  if (choices.length === 0) {
    return null;
  }

  return (
    <motion.section
      aria-label={title}
      variants={revealVariants(prefersReducedMotion)}
      transition={revealTransition(prefersReducedMotion)}
      className="flex w-full flex-col gap-2"
    >
      <p className="px-1 text-sm font-medium text-text/50">{title}</p>

      <div className="flex flex-col overflow-hidden rounded-[calc(28px*var(--round))] border border-line bg-wash">
        {choices.map((choice) => (
          <ServerChoice
            key={choice.address}
            choice={choice}
            onChoose={onChoose}
            isDisabled={isDisabled}
          />
        ))}
      </div>
    </motion.section>
  );
};

ServerChoices.displayName = "ServerChoices";

export { ServerChoices };
