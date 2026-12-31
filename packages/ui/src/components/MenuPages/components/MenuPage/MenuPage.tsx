import { motion, useIsPresent, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceUI/animations/reveal";
import { stepSlide } from "@ValenceUI/animations/stepSlide";
import type { MenuPageProps } from "@ValenceUI/MenuPage.types";

/**
 * One page of a menu that goes deeper, arriving from the side it was reached from and leaving by the
 * other; once it is on its way out it can no longer be reached, so nothing lands on a page that is
 * going.
 *
 * @param direction - Which way the menu is travelling: 1 deeper, -1 back.
 * @param children - What the page holds.
 * @param ref - Handed on to the page, so it can be laid over what replaces it as it leaves.
 */
const MenuPage = ({ direction, children, ref }: MenuPageProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isPresent = useIsPresent();

  return (
    <motion.div
      ref={ref}
      custom={direction}
      variants={stepSlide(prefersReducedMotion)}
      initial="enter"
      animate="center"
      exit="exit"
      transition={revealTransition(prefersReducedMotion)}
      inert={!isPresent}
      data-menu-page
      className="flex flex-col"
    >
      {children}
    </motion.div>
  );
};

MenuPage.displayName = "MenuPage";

export { MenuPage };
