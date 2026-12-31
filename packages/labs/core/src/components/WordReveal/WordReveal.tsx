import { cn } from "@ValenceLabs/core/functions/cn";
import type { WordRevealProps } from "@ValenceLabs/core/components/WordReveal/WordReveal.types";
import "@ValenceLabs/core/components/WordReveal/wordReveal.css";

const LETTER_STEP = 0.035;

/**
 * A word that opens out beside whatever stands before it once it is told to, the room for it
 * springing open and its letters rising into place one after another. Hidden from screen readers,
 * since what it spells is said once elsewhere.
 *
 * @param word - The word.
 * @param isShown - Whether it has opened yet.
 * @param hasArrived - Whether it was already open before this was drawn, so it is simply there.
 * @param className - Extra classes for the room it opens into.
 * @param wordClassName - Extra classes for the lettering.
 */
const WordReveal = ({
  word,
  isShown,
  hasArrived = false,
  className,
  wordClassName,
}: WordRevealProps) => (
  <span
    aria-hidden
    data-shown={isShown || undefined}
    className={cn(
      "grid grid-cols-[0fr] data-shown:grid-cols-[1fr]",
      !hasArrived &&
        "motion-safe:transition-[grid-template-columns] motion-safe:duration-[0.45s] motion-safe:ease-(--ease-out)",
      className,
    )}
  >
    <span className="flex min-w-0 overflow-hidden">
      <span className={cn("flex whitespace-pre font-sans font-medium text-text", wordClassName)}>
        {[...word].map((letter, at) => (
          <span
            key={`${letter}-${at.toString()}`}
            style={{ animationDelay: `${(0.08 + at * LETTER_STEP).toString()}s` }}
            className={cn(
              "inline-block",
              !isShown && "opacity-0",
              isShown &&
                !hasArrived &&
                "motion-safe:animate-[v-letter-rise_0.45s_var(--ease-bounce)_both]",
            )}
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  </span>
);

WordReveal.displayName = "WordReveal";

export { WordReveal };
