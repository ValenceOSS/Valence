import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Pagination } from "@ValenceLabs/core/components/Pagination/Pagination";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { PersonPortraitsProps } from "@ValenceScreens/components/PersonDialog/components/PersonPortraits/PersonPortraits.types";
import { t } from "@ValenceI18n/t";

/**
 * The pictures of somebody the catalogue has, one at a time, turned through with the arrows or the
 * dots. A single picture is drawn alone, with nothing to turn.
 *
 * @param portraits - Where to fetch each picture, the one they are best known by first.
 * @param className - Extra classes for the caller's own layout.
 */
const PersonPortraits = ({ portraits, className }: PersonPortraitsProps) => {
  const [at, setAt] = useState(0);
  const isStill = useReducedMotionConfig() === true;
  const count = portraits.length;
  const shownAt = count === 0 ? 0 : Math.min(at, count - 1);
  const first = portraits[0];

  useEffect(() => {
    setAt(0);
  }, [first]);

  return (
    <div className={cn("relative size-full", className)}>
      <AnimatePresence initial={false}>
        <motion.img
          key={portraits[shownAt]}
          src={portraits[shownAt]}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: isStill ? 0 : 0.2, ease: "easeOut" }}
          className="absolute inset-0 size-full object-cover"
        />
      </AnimatePresence>

      {count < 2 ? null : (
        <>
          <div className="absolute inset-y-0 start-2 flex items-center">
            <Button
              variant="glass"
              size="sm"
              icon={ChevronLeftIcon}
              label={t("common.previous")}
              onClick={() => {
                setAt((shownAt - 1 + count) % count);
              }}
            />
          </div>

          <div className="absolute inset-y-0 end-2 flex items-center">
            <Button
              variant="glass"
              size="sm"
              icon={ChevronRightIcon}
              label={t("common.next")}
              onClick={() => {
                setAt((shownAt + 1) % count);
              }}
            />
          </div>

          <div className="absolute inset-x-0 bottom-2 flex justify-center">
            <Pagination
              look="dots"
              tone="overlay"
              count={count}
              page={shownAt}
              onPageChange={setAt}
              label={t("screens.personDialog.pictures")}
            />
          </div>
        </>
      )}
    </div>
  );
};

PersonPortraits.displayName = "PersonPortraits";

export { PersonPortraits };
