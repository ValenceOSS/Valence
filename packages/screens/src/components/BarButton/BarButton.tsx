import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { BarButtonProps } from "@ValenceScreens/components/BarButton/BarButton.types";

/**
 * Draws one of the round controls along a listening bar, lit while the thing it stands for is on.
 *
 * @param label - What pressing it does, which is also its tooltip.
 * @param litGlyph - The filled drawing to show while it is lit.
 * @param glyph - The icon.
 * @param face - Instead of a glyph, a drawing of its own, such as the heart that pops as a song is
 *   liked.
 * @param badge - A small mark at the icon's corner, for a setting with more than on and off, which
 *   springs in as that setting comes on and shrinks away as it goes.
 * @param iconSize - How large the icon is.
 * @param isLit - Whether the thing it stands for is on, which colours it.
 * @param isDisabled - Whether it can be pressed at all.
 * @param className - Extra classes for the caller's own layout.
 * @param onClick - Told it was pressed.
 */
const BarButton = ({
  label,
  glyph,
  litGlyph,
  face,
  badge,
  iconSize = 18,
  isLit = false,
  isDisabled = false,
  className,
  onClick,
}: BarButtonProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;

  return (
    <Button
      variant={isLit ? "ghost" : "subtle"}
      size="sm"
      shape="pill"
      aria-label={label}
      tooltip={false}
      pressed={isLit}
      disabled={isDisabled}
      className={cn("relative aspect-square px-0", className)}
      onClick={onClick}
    >
      {glyph === undefined ? (
        face
      ) : (
        <Icon
          of={glyph}
          {...(litGlyph === undefined ? {} : { whenActive: litGlyph })}
          size={iconSize}
          isActive={isLit}
        />
      )}
      <AnimatePresence initial={false}>
        {badge === undefined ? null : (
          <motion.span
            key="badge"
            className="absolute top-0.5 end-0.5 flex text-current"
            initial={isStill ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
            animate={isStill ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={isStill ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0.2 }}
          >
            <Icon of={badge} size={Math.round(iconSize / 2)} />
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
};

BarButton.displayName = "BarButton";

export { BarButton };
