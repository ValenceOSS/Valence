import { useEffect, useRef } from "react";
import { useReducedMotionConfig } from "motion/react";
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "@keyline-icons/react/fill";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { CoverCarouselProps } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/components/CoverCarousel/CoverCarousel.types";
import { t } from "@ValenceI18n/t";

const RING_ROOM = 4;

/**
 * Covers to choose one of, large enough to read, in a row that starts at the left as a shelf does and
 * slides sideways: the one chosen with a ring round it and the rest dimmed, each with a line under it
 * saying whose it is. A cover is chosen by pressing it, by the pair of arrows in the row's header —
 * beside its name rather than over the artwork, as a shelf's are — or by the arrow keys, and the row
 * slides only as far as it must to keep the chosen one in sight.
 *
 * @param label - What is being chosen.
 * @param choices - The covers, in order.
 * @param chosen - The cover chosen.
 * @param onChoose - Told the cover chosen.
 */
const CoverCarousel = ({ label, choices, chosen, onChoose }: CoverCarouselProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const scroller = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const hasShown = useRef(false);
  const at = Math.max(
    choices.findIndex((one) => one.key === chosen),
    0,
  );

  useEffect(() => {
    const box = scroller.current;
    const card = cards.current.get(chosen);

    if (box === null || card === undefined) {
      return;
    }

    const start = card.offsetLeft - box.offsetLeft - RING_ROOM;
    const end = card.offsetLeft - box.offsetLeft + card.offsetWidth + RING_ROOM;
    const left =
      start < box.scrollLeft
        ? start
        : end > box.scrollLeft + box.clientWidth
          ? end - box.clientWidth
          : null;

    if (left !== null) {
      box.scrollTo({
        left,
        behavior: hasShown.current && prefersReducedMotion !== true ? "smooth" : "auto",
      });
    }

    hasShown.current = true;
  }, [chosen, prefersReducedMotion]);

  const step = (by: number) => {
    const next = choices[at + by];

    if (next !== undefined) {
      onChoose(next.key);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-text">{label}</span>
        <span className="ms-auto flex items-center">
          <ButtonGroup
            label={t("screens.adminArea.coverCarousel.browseName", { name: label })}
            variant="glass"
          >
            <Button
              variant="glass"
              size="sm"
              label={t("common.previous")}
              tooltip={false}
              disabled={at === 0}
              onClick={() => {
                step(-1);
              }}
              icon={ChevronLeftIcon}
            ></Button>
            <Button
              variant="glass"
              size="sm"
              label={t("common.next")}
              tooltip={false}
              disabled={at === choices.length - 1}
              onClick={() => {
                step(1);
              }}
              icon={ChevronRightIcon}
            ></Button>
          </ButtonGroup>
        </span>
      </div>

      <div
        ref={scroller}
        role="group"
        aria-label={label}
        className="valence-rail -mx-1 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto p-1"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        {choices.map((one) => {
          const isChosen = one.key === chosen;

          return (
            <span
              key={one.key}
              ref={(node) => {
                if (node === null) {
                  cards.current.delete(one.key);
                } else {
                  cards.current.set(one.key, node);
                }
              }}
              className={cn(
                "flex w-46 shrink-0 snap-start flex-col items-center gap-2 transition-[opacity,transform] duration-200 motion-reduce:transition-none",
                isChosen ? "opacity-100" : "opacity-60 hover:opacity-90",
              )}
            >
              <Button
                variant="plain"
                size="xs"
                pressed={isChosen}
                aria-label={one.label}
                tooltip={false}
                morph={false}
                className={cn(
                  "h-auto rounded-2xl p-1 ring-2 [&>.v-btn-text]:contents",
                  isChosen ? "ring-text" : "ring-transparent",
                )}
                onClick={() => {
                  onChoose(one.key);
                }}
              >
                <img src={one.src} alt="" className="size-44 rounded-xl object-cover" />
              </Button>
              <span
                className={cn(
                  "w-full truncate text-center text-xs",
                  isChosen ? "text-text" : "text-muted",
                )}
              >
                {one.caption}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

CoverCarousel.displayName = "CoverCarousel";

export { CoverCarousel };
