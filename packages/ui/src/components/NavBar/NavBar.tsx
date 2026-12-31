import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { ChevronDown as ChevronDownIcon, Menu as MenuIcon } from "@keyline-icons/react";
import { ActionMenu } from "@ValenceUI/ActionMenu";
import { AnimatedIcon } from "@ValenceUI/AnimatedIcon";
import { Button } from "@ValenceUI/Button";
import { Link } from "@ValenceUI/Link";
import { Icon } from "@ValenceUI/Icon";
import { OptionMenu } from "@ValenceUI/OptionMenu";
import { SlidingMark } from "@ValenceUI/SlidingMark";
import { cn } from "@ValenceUI/cn";
import { useFitWidth } from "@ValenceUI/useFitWidth";
import { menuGroupsOf } from "@ValenceUI/menuGroupsOf";
import { letterArrival, openSpring, popArrival } from "@ValenceUI/animations/reveal";
import { useOpenAction } from "@ValenceUI/useOpenAction";
import type { NavBarProps } from "@ValenceUI/NavBar.types";
import { t } from "@ValenceI18n/t";

const TOOL_STEP = 0.05;

const TOOL_LEAD = 0.08;

const CAPSULE_LEAD = 0.05;

const PLACE_STEP = 0.07;

const LETTER_STEP = 0.022;

const MARK_POPS_AFTER = 0.18;

const ARRIVAL_MS = 1400;

const MOVES = "transition-colors duration-[var(--duration-fast)] ease-[var(--ease-soft)]";

const GLASS = [
  "backdrop-blur-2xl backdrop-saturate-150",
  "bg-[color-mix(in_oklab,var(--color-text)_9%,transparent)] opaque:bg-surface-raised",
  "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-text)_14%,transparent),var(--shadow-capsule)]",
].join(" ");

const OPENS = [
  "transition-[width,margin,opacity] duration-[var(--duration-base)] ease-[var(--ease-soft)]",
  "motion-reduce:transition-none",
].join(" ");

/**
 * The platform's one navigation bar, along the top of the window: the mark at the left, the places
 * in a capsule of glass floating in the middle as the television draws them, and the tools at the
 * right, which do something rather than going somewhere.
 *
 * Clear while the page is at its top, so the first thing somebody sees is the page rather than
 * chrome laid over it, and painted in as they scroll, so whatever passes beneath does not run
 * through the words. How far painted in it is belongs to the page, since only the page knows how
 * far it has been scrolled and where its content begins.
 *
 * It follows the scroll rather than switching at a point in it. A switch is all or nothing however
 * softly it eases, and on a page with a hero there is a long stretch of scroll before anything
 * reaches the bar — room for it to arrive gradually, and a snap to solid a few pixels in wastes it.
 *
 * The paint is a layer of its own, so that one opacity carries the colour, the blur and the edge
 * together: a blur behind glass cannot be eased on its own, and would jump while the colour faded.
 *
 * One pill rests behind where you are and springs to whatever place the pointer passes over, as
 * the television's tab bar and the phone's do: solid, with the word on it turned to the page's
 * colour, wherever it is. The tools
 * have a quiet pill of their own, only under the pointer. Places are words wherever there is room for them and their icons where
 * there is not — and the place being stood on carries its icon beside its word as well, so where you
 * are is said twice rather than only by the mark behind it. That icon holds still under the pointer:
 * it sits beside a word rather than standing in for one, and a lift or a wipe there reads as the
 * word jumping; the tools are always icons, named on hover.
 *
 * On a narrow screen the places fold into a menu behind one mark, because the row of them there is
 * icons with their words suppressed — a line of glyphs to be guessed at rather than read. A menu
 * gives each one its word back and says which is being stood on. The tools stay out on the bar
 * beside it: searching and the rest are done from wherever you are, and burying them a tap deeper
 * to tidy the bar would cost more than the tidying is worth.
 *
 * An action whose control has a panel open is held still while it is open, because a popover is
 * anchored to the icon that opened it and a gesture played underneath it would shove the panel.
 *
 * A place that was just pressed is lit from the press itself rather than from the address, because
 * the address arrives a commit later: reading the mark from it alone sent the mark back to the place
 * you had left and then forward again, which is the one movement a travelling mark must never make.
 *
 * Focus moving from one place to the next is not focus leaving the bar. A blur is raised by the
 * control being left and rises through the bar, so treating any of them as the pointer leaving
 * dropped the highlight in the middle of a press — the same flick back, by a second route.
 *
 * Something the pointer is on is lit, and so is something keyboard focus has reached — but not
 * something focus was merely handed back to. Closing a dialog returns focus to the control that
 * opened it, and lighting on any focus left that control marked as the place you were long after
 * the dialog had gone.
 *
 * @param brand - The mark at the left of the bar.
 * @param items - The places, in the order they are shown, in a capsule that springs open when the bar
 *   first appears, each name then written in a letter at a time and the place being stood on popping
 *   in behind its name.
 * @param selectedId - Which place is being stood on.
 * @param onSelect - Told which place was chosen.
 * @param actions - The tools at the right. They pop in one after another, left to right, when the bar first
 *   appears; a tool marked as arriving on its own draws that itself.
 * @param trailing - Anything else to stand at the far right, after the tools, such as words a
 *   screen with nowhere to go needs said.
 * @param solidity - How far painted in it is, from clear at nothing to solid at one. Solid where
 *   the page does not say, since a bar that cannot be read over content is worse than one that is
 *   never clear.
 * @param className - Extra classes for the caller's own layout.
 */
const NavBar = ({
  brand,
  items,
  selectedId,
  onSelect,
  actions = [],
  trailing,
  solidity = 1,
  className,
}: NavBarProps) => {
  const [pointedAt, setPointedAt] = useState<string | null>(null);
  const { actionsRef, openAction } = useOpenAction();
  const isStill = useReducedMotionConfig() === true;
  const placesRef = useRef<HTMLUListElement | null>(null);
  const placesWidth = useFitWidth(placesRef);
  const [hasOpened, setHasOpened] = useState(false);
  const [isArriving, setIsArriving] = useState(true);

  useEffect(() => {
    const done = setTimeout(() => {
      setIsArriving(false);
    }, ARRIVAL_MS);

    return () => {
      clearTimeout(done);
    };
  }, []);

  const isInThePlaces = items.some((item) => item.id === pointedAt);
  const litPlace = isInThePlaces ? pointedAt : selectedId;

  const placeMark = (
    <SlidingMark
      group="nav-bar-places"
      feel="liquid"
      className="rounded-full bg-[var(--color-text)]"
      {...(isArriving ? { popsInAfter: MARK_POPS_AFTER } : {})}
    />
  );

  const toolMark = (
    <SlidingMark
      group="nav-bar-tools"
      feel="liquid"
      className="rounded-full bg-[color-mix(in_oklab,var(--color-text)_16%,transparent)]"
    />
  );

  return (
    <header className={cn("valence-navbar fixed inset-x-0 top-0 z-30", className)}>
      <motion.span
        aria-hidden
        data-slot="nav-bar-fill"
        style={{ opacity: solidity }}
        className="pointer-events-none absolute inset-0 -z-10 bg-surface/85 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl opaque:bg-surface"
      />

      <nav
        aria-label={t("common.sections")}
        onPointerLeave={() => {
          setPointedAt(null);
        }}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget)) {
            return;
          }

          setPointedAt(null);
        }}
        className="flex h-16 items-center gap-4 px-4 sm:gap-6 sm:px-6"
      >
        <div className="flex flex-1 basis-0 items-center gap-3">
          {brand === undefined ? null : <span className="flex shrink-0 items-center">{brand}</span>}

          <ActionMenu
            label={t("common.places")}
            className="shrink-0 md:hidden"
            trigger={<Icon of={MenuIcon} size={20} />}
            groups={[
              {
                items: items.map((item) => ({
                  id: item.id,
                  label: item.label,
                  ...(item.icon === undefined ? {} : { icon: item.icon }),
                  ...(item.id === selectedId ? { detail: t("common.here") } : {}),
                  onChoose: () => {
                    onSelect(item.id);
                  },
                })),
              },
            ]}
          />
        </div>

        <div
          className={cn(
            "hidden min-w-0 shrink rounded-full p-1",
            GLASS,
            items.length === 0 ? null : "md:flex",
          )}
        >
          <motion.div
            className="flex min-w-0 overflow-hidden rounded-full"
            initial={isStill ? false : { width: 0 }}
            animate={{ width: hasOpened ? "auto" : (placesWidth ?? 0) }}
            transition={hasOpened ? { duration: 0 } : { ...openSpring, delay: CAPSULE_LEAD }}
            onAnimationComplete={() => {
              setHasOpened(placesWidth !== null);
            }}
          >
            <ul
              ref={placesRef}
              className="valence-rail flex min-w-0 items-center gap-0.5 overflow-x-auto"
            >
              {items.map((item, place) => {
                const isCurrent = item.id === selectedId;

                const look = cn(
                  "relative isolate flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.9375rem] font-semibold",
                  "coarse:h-11",
                  MOVES,
                  litPlace === item.id ? "text-[var(--color-surface)]" : "text-text",
                );
                const pointAt = () => {
                  setPointedAt(item.id);
                };
                const face = (
                  <>
                    {litPlace === item.id ? placeMark : null}

                    {item.icon === undefined ? null : (
                      <span
                        className={cn(
                          "relative z-10 flex overflow-hidden",
                          OPENS,
                          isCurrent
                            ? "md:-mx-0.5 md:w-[1.375rem] md:px-0.5 md:opacity-100"
                            : "md:-ms-2 md:w-0 md:opacity-0",
                        )}
                      >
                        <AnimatedIcon
                          isPlaying={!isCurrent && pointedAt === item.id}
                          icon={isCurrent ? (item.activeIcon ?? item.icon) : item.icon}
                          {...(isCurrent || item.gesture === undefined
                            ? {}
                            : { gesture: item.gesture })}
                          {...(isCurrent || item.activeIcon === undefined
                            ? {}
                            : { activeIcon: item.activeIcon })}
                        />
                      </span>
                    )}

                    <span className="relative z-10 hidden md:inline-flex">
                      <span className="sr-only">{item.label}</span>

                      <span aria-hidden className="flex whitespace-pre">
                        {[...item.label].map((letter, at) => (
                          <motion.span
                            key={`${letter}-${at.toString()}`}
                            className="inline-block"
                            {...letterArrival(
                              CAPSULE_LEAD + 0.15 + place * PLACE_STEP + at * LETTER_STEP,
                              isStill,
                            )}
                          >
                            {letter}
                          </motion.span>
                        ))}
                      </span>
                    </span>
                  </>
                );

                const button =
                  item.href !== undefined && item.choices === undefined ? (
                    <Link
                      href={item.href}
                      look="bare"
                      label={item.label}
                      isCurrent={isCurrent}
                      onPointerEnter={pointAt}
                      onFocus={(event) => {
                        if (event.target.matches(":focus-visible")) {
                          pointAt();
                        }
                      }}
                      onNavigate={() => {
                        pointAt();
                        onSelect(item.id);
                      }}
                      className={look}
                    >
                      {face}
                    </Link>
                  ) : (
                    <Button
                      variant="bare"
                      size="none"
                      label={item.label}
                      hasTooltip={false}
                      aria-current={isCurrent ? "page" : undefined}
                      onPointerEnter={pointAt}
                      onFocus={(event) => {
                        if (event.target.matches(":focus-visible")) {
                          pointAt();
                        }
                      }}
                      onClick={() => {
                        pointAt();
                        onSelect(item.id);
                      }}
                      className={look}
                    >
                      {face}
                    </Button>
                  );

                const { choices } = item;
                const groups =
                  choices === undefined
                    ? []
                    : menuGroupsOf(
                        choices.label,
                        choices.options,
                        choices.selectedId,
                        choices.onSelect,
                      );

                return (
                  <li key={item.id} className="flex shrink-0 items-center">
                    {item.choices === undefined ? (
                      button
                    ) : (
                      <OptionMenu
                        label={item.choices.label}
                        align="start"
                        anchor={button}
                        groups={groups}
                      />
                    )}

                    {item.choices === undefined ? null : (
                      <OptionMenu
                        label={item.choices.label}
                        triggerShape="icon"
                        align="start"
                        className="hidden coarse:inline-flex"
                        trigger={<Icon of={ChevronDownIcon} size={14} />}
                        groups={groups}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </div>

        <div ref={actionsRef} className="flex flex-1 basis-0 items-center justify-end">
          {actions.map((action, at) =>
            action.control === undefined ? (
              <Button
                key={action.id}
                variant="bare"
                size="none"
                data-highlight={action.id}
                label={action.label}
                tooltipDelayMilliseconds={0}
                aria-current={action.isCurrent === true ? "page" : undefined}
                onPointerEnter={() => {
                  setPointedAt(action.id);
                }}
                onFocus={(event) => {
                  if (event.target.matches(":focus-visible")) {
                    setPointedAt(action.id);
                  }
                }}
                onClick={action.onSelect}
                className={cn(
                  "relative flex size-8.5 shrink-0 items-center justify-center rounded-full text-sm",
                  "coarse:size-11",
                  MOVES,
                  "text-text",
                )}
              >
                {pointedAt === action.id ? toolMark : null}

                <motion.span
                  className="relative z-10 flex"
                  {...popArrival(
                    TOOL_LEAD + at * TOOL_STEP,
                    isStill || action.arrivesOnItsOwn === true,
                  )}
                >
                  <AnimatedIcon
                    isPlaying={pointedAt === action.id}
                    isStilled={openAction === action.id}
                    icon={
                      action.isCurrent === true ? (action.activeIcon ?? action.icon) : action.icon
                    }
                    {...(action.gesture === undefined ? {} : { gesture: action.gesture })}
                    {...(action.activeIcon === undefined ? {} : { activeIcon: action.activeIcon })}
                  />
                </motion.span>

                {action.badge === undefined ? null : (
                  <span className="absolute -end-0.5 -top-0.5 z-10">{action.badge}</span>
                )}
              </Button>
            ) : (
              <div
                key={action.id}
                data-highlight={action.id}
                onPointerEnter={() => {
                  setPointedAt(action.id);
                }}
                onFocus={(event) => {
                  if (event.target.matches(":focus-visible")) {
                    setPointedAt(action.id);
                  }
                }}
                className={cn("relative flex items-center", MOVES, "text-text")}
              >
                {pointedAt === action.id ? toolMark : null}

                <motion.span
                  className="relative z-10 flex"
                  {...popArrival(
                    TOOL_LEAD + at * TOOL_STEP,
                    isStill || action.arrivesOnItsOwn === true,
                  )}
                >
                  <AnimatedIcon
                    isPlaying={pointedAt === action.id}
                    isStilled={openAction === action.id}
                    icon={action.control}
                    {...(action.gesture === undefined ? {} : { gesture: action.gesture })}
                  />
                </motion.span>
              </div>
            ),
          )}

          {trailing === undefined ? null : (
            <div className="ms-2 flex shrink-0 items-center gap-3">{trailing}</div>
          )}
        </div>
      </nav>
    </header>
  );
};

NavBar.displayName = "NavBar";

export { NavBar };
