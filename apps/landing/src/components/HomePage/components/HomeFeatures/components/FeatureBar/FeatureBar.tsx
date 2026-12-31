import { motion, useTransform } from "motion/react";
import type { FeatureBarProps } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureBar/FeatureBar.types";

/**
 * A thin bar that fills as the page is scrolled through one kind of thing Valence does.
 *
 * @param progress - How far through the whole section the page has scrolled, from nothing to one.
 * @param index - Which kind this bar belongs to.
 * @param count - How many kinds share the section.
 */
const FeatureBar = ({ progress, index, count }: FeatureBarProps) => {
  const fill = useTransform(progress, (at) => Math.min(1, Math.max(0, at * count - index)));

  return (
    <div className="mb-3 mt-4 h-0.5 overflow-hidden rounded-full bg-border">
      <motion.span style={{ scaleX: fill }} className="block size-full origin-left bg-text" />
    </div>
  );
};

FeatureBar.displayName = "FeatureBar";

export { FeatureBar };
