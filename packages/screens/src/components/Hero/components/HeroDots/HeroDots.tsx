import { useState } from "react";
import { useMotionValue, useMotionValueEvent } from "motion/react";
import { Pagination } from "@ValenceLabs/core/components/Pagination/Pagination";
import type { HeroDotsProps } from "@ValenceScreens/components/Hero/components/HeroDots/HeroDots.types";

/**
 * The hero's dots, one per featured title, the current one filling as the hero waits to turn, so only the dots
 * draw again as it fills.
 *
 * @param turn - How far the hero is towards turning, where it turns on its own.
 */
const HeroDots = ({ count, page, names, label, onPageChange, turn }: HeroDotsProps) => {
  const still = useMotionValue(0);
  const [progress, setProgress] = useState(turn?.get() ?? 0);
  useMotionValueEvent(turn ?? still, "change", setProgress);

  return (
    <Pagination
      look="dots"
      count={count}
      page={page}
      names={names}
      label={label}
      tone="overlay"
      onPageChange={onPageChange}
      {...(turn === undefined ? {} : { progress })}
    />
  );
};

HeroDots.displayName = "HeroDots";

export { HeroDots };
