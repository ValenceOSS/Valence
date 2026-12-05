import { motion, useReducedMotionConfig } from 'motion/react';
import { ServerChoice } from './components/ServerChoice/ServerChoice';
import { revealTransition, revealVariants } from '@ValenceUI/animations/reveal';
import type { ServerChoicesProps } from './ServerChoices.types';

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
      className="flex w-full max-w-sm flex-col gap-2"
    >
      <p className="text-center text-sm text-text-muted">{title}</p>

      {choices.map((choice) => (
        <ServerChoice
          key={choice.address}
          choice={choice}
          onChoose={onChoose}
          isDisabled={isDisabled}
        />
      ))}
    </motion.section>
  );
};

ServerChoices.displayName = 'ServerChoices';

export { ServerChoices };
