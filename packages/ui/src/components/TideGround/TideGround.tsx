import { FoldGradient } from "@ValenceUI/FoldGradient";
import { useReducedMotionConfig } from "motion/react";
import { useSiteTheme } from "@ValenceUI/TideGround/useSiteTheme";
import { TIDE } from "@ValenceUI/tokens/TIDE";

/**
 * A ground of slow folding sheets of light cut into glassy strips, in Valence's blues: lit up out of
 * near black in dark mode, and laid over the page's own grey in light. Still for whoever asked for
 * stillness.
 */
const TideGround = () => {
  const isStill = useReducedMotionConfig() === true;
  const look = TIDE[useSiteTheme()];

  return (
    <FoldGradient
      colors={[...look.colors]}
      bgColor={look.bgColor}
      shadowColor={look.shadowColor}
      softness={0.8}
      saturation={look.saturation}
      rotation={52}
      zoom={9}
      ribbon={0.6}
      ribbonWidth={1.3}
      speed={isStill ? 0 : 1}
      className="absolute inset-0 -z-10"
    />
  );
};

TideGround.displayName = "TideGround";

export { TideGround };
