import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HoverHighlight } from "@ValenceLabs/core/components/HoverHighlight/HoverHighlight";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { useSlidingHighlight } from "@ValenceLabs/core/functions/useSlidingHighlight";
import { ChevronRight as ChevronRightIcon, X as XIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { HowToFix } from "@ValenceScreens/components/HowToFix/HowToFix";
import { ConcernMark } from "@ValenceScreens/components/AdminArea/components/ConcernMark/ConcernMark";
import type { ConcernListProps } from "@ValenceScreens/components/AdminArea/components/ConcernList/ConcernList.types";
import { t } from "@ValenceI18n/t";

/**
 * What needs a person in the admin area, as a list. Each concern is pressable and opens
 * the panel it can be dealt with in, so being told about a problem and getting to it are one gesture
 * rather than two. A concern that stands for several things — three indexers failing — opens in place
 * instead, to list each with its own reason and a way on to the panel. Each can also be dismissed,
 * for a problem somebody knows about and has chosen to live with. Its mark is coloured by how bad it
 * is: red for broken, amber for needing attention, muted for setting up.
 *
 * @param concerns - What is wrong, worst first.
 * @param onOpenPanel - Called with the panel a concern is dealt with in, and what to narrow it to
 *   where the concern says.
 * @param onDismiss - Called with a concern somebody dismissed.
 */
const ConcernList = ({ concerns, onOpenPanel, onDismiss }: ConcernListProps) => {
  const [opened, setOpened] = useState<string | null>(null);
  const isStill = useReducedMotion() === true;
  const { containerRef, rect, follow, clear } = useSlidingHighlight();

  if (concerns.length === 0) {
    return null;
  }

  return (
    <div ref={containerRef} className="relative" onPointerMove={follow} onPointerLeave={clear}>
      <HoverHighlight rect={rect} />

      <ul className="relative flex flex-col divide-y divide-line">
        {concerns.map((concern) => (
          <li key={concern.id} className="flex flex-col">
            <span data-highlight={concern.id} className="flex items-center gap-1 pe-1.5">
              <Button
                variant="plain"
                morph={false}
                tooltip={false}
                className="flex h-auto min-w-0 flex-1 items-center justify-start gap-3 rounded-md px-3 py-2.5 text-start"
                {...(concern.items === undefined ? {} : { "aria-expanded": opened === concern.id })}
                onClick={() => {
                  if (concern.items === undefined) {
                    onOpenPanel(concern.panel, concern.search);

                    return;
                  }

                  setOpened((was) => (was === concern.id ? null : concern.id));
                }}
              >
                <ConcernMark tone={concern.tone} className="mt-0.5" />

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm text-text">{concern.title}</span>
                  <span className="truncate text-xs text-muted">{concern.detail}</span>
                </span>

                <Icon
                  of={ChevronRightIcon}
                  size={14}
                  tone="muted"
                  className={
                    concern.items !== undefined && opened === concern.id
                      ? "shrink-0 rotate-90 transition-transform"
                      : "shrink-0 transition-transform"
                  }
                />
              </Button>

              <HowToFix href={concern.help} />

              <Button
                variant="ghost"
                size="sm"
                label={t("screens.adminArea.concernsBanner.dismissTitle", {
                  title: concern.title,
                })}
                onClick={() => {
                  onDismiss(concern);
                }}
                icon={XIcon}
              />
            </span>

            <AnimatePresence initial={false}>
              {concern.items === undefined || opened !== concern.id ? null : (
                <motion.div
                  key="items"
                  initial={isStill ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={isStill ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                  exit={isStill ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: isStill ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-col gap-3 pb-3 ps-10 pe-3">
                    <ul className="flex flex-col gap-2">
                      {concern.items.map((item) => (
                        <li key={item.name} className="flex flex-col gap-0.5 text-sm">
                          <span className="font-medium text-text">{item.name}</span>
                          <span className="text-xs text-muted">{item.problem}</span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="self-start"
                      onClick={() => {
                        onOpenPanel(concern.panel, concern.search);
                      }}
                    >
                      {t("screens.adminArea.concernsBanner.goToPanel", {
                        panel: concern.panel,
                      })}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ul>
    </div>
  );
};

ConcernList.displayName = "ConcernList";

export { ConcernList };
