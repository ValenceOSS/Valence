import { useContext } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { IsInDialogSections } from "@ValenceScreens/components/DialogSections/IsInDialogSections";
import { AreSectionsOpen } from "@ValenceScreens/components/DialogSections/AreSectionsOpen";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { DialogSectionProps } from "@ValenceScreens/components/DialogSection/DialogSection.types";

const RISING = {
  hidden: { opacity: 0, y: 18 },
  shown: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 320, damping: 34, mass: 0.9 },
  },
} as const;

const FADING = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.18, ease: "easeOut" } },
} as const;

/**
 * One section of a dialog below its artwork, as a labs well card, or a titled section among sections
 * that stand open, rising into place in its turn inside a `DialogSections`.
 *
 * @param heading - What the section is, drawn at its top.
 * @param children - What goes in it.
 * @param className - Extra classes for the panel's own layout.
 */
const DialogSection = ({ heading, children, className }: DialogSectionProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isArriving = useContext(IsInDialogSections);

  const isOpen = useContext(AreSectionsOpen);

  const panel = isOpen ? (
    heading === undefined ? (
      <div className={cn("flex flex-col gap-4", className)}>{children}</div>
    ) : (
      <Section title={heading} size="shelf" className={className}>
        {children}
      </Section>
    )
  ) : (
    <Card
      look="well"
      padding="md"
      {...(heading === undefined ? {} : { title: heading })}
      className={className}
    >
      {children}
    </Card>
  );

  return isArriving ? (
    <motion.div variants={prefersReducedMotion === true ? FADING : RISING}>{panel}</motion.div>
  ) : (
    panel
  );
};

DialogSection.displayName = "DialogSection";

export { DialogSection };
