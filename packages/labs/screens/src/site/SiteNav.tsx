import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@ValenceLabs/screens/site/ThemeToggle";
import type { FocusEvent } from "react";
import type { Variants } from "motion/react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useTransform,
  useReducedMotionConfig,
} from "motion/react";
import {
  ChevronDown as ChevronDownIcon,
  Home as HomeIcon,
  Menu as MenuIcon,
  X as XIcon,
} from "@keyline-icons/react/fill";
import { DISCORD_URL } from "@ValenceCore/project/DISCORD_URL";
import { VALENCE_REPOSITORY_URL } from "@ValenceCore/project/VALENCE_REPOSITORY_URL";
import { t } from "@ValenceI18n/t";
import { brandIcon } from "@ValenceLabs/core/components/BrandGlyph/brandIcon";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { HoverHighlight } from "@ValenceLabs/core/components/HoverHighlight/HoverHighlight";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { NAV_GROUPS } from "@ValenceLabs/screens/site/NAV_GROUPS";
import { NAV_HUES } from "@ValenceLabs/screens/site/NAV_HUES";
import { INKED_GROUPS } from "@ValenceLabs/screens/site/INKED_GROUPS";
import { MenuPlace } from "@ValenceLabs/screens/site/MenuPlace";
import { NavEntry } from "@ValenceLabs/screens/site/NavEntry";
import { NavLink } from "@ValenceLabs/screens/site/NavLink";
import { ON_DARK } from "@ValenceLabs/screens/site/ON_DARK";
import { useFitHeight } from "@ValenceLabs/screens/site/useFitHeight";
import { whereTo } from "@ValenceLabs/screens/site/whereTo";
import { StackingMark } from "@ValenceLabs/core/components/StackingMark/StackingMark";
import { usePageScroll } from "@ValenceLabs/screens/site/usePageScroll";
import { useSlidingHighlight } from "@ValenceLabs/core/functions/useSlidingHighlight";
import type { NavTarget, SiteNavProps } from "@ValenceLabs/screens/site/SiteNav.types";

const HOME = { site: "landing", path: "/" } as const satisfies NavTarget;

const GET_STARTED = { site: "docs", path: "/start/introduction" } as const satisfies NavTarget;

const GITHUB = brandIcon("github", 18);

const DISCORD = brandIcon("discord", 18);

const HOME_PLACE = { ...HOME, label: "common.home", icon: HomeIcon } as const;

const STAR_COUNT_FORMAT = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const FILLED_AT_PX = 80;

const QUIET = "bg-transparent! px-3";

const OPEN_INTENT_MS = 70;

const CLOSE_GRACE_MS = 140;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const EASE_SLIDE = [0.32, 0.72, 0, 1] as const;

const SHIFT_PX = 24;

const SECTION: Variants = {
  hidden: (direction: number) => ({ opacity: 0, x: direction * SHIFT_PX }),
  shown: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.28, ease: EASE_OUT, staggerChildren: 0.03, delayChildren: 0.03 },
  },
  gone: (direction: number) => ({
    opacity: 0,
    x: direction * -SHIFT_PX,
    transition: { duration: 0.14, ease: EASE_OUT },
  }),
};

const ENTRY: Variants = {
  hidden: { opacity: 0, y: 6 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } },
  gone: { opacity: 0 },
};

const STILL: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.12 } },
  gone: { opacity: 0, transition: { duration: 0.08 } },
};

const MENU: Variants = {
  shut: { height: 0, transition: { duration: 0.3, ease: EASE_SLIDE } },
  open: { height: "auto", transition: { duration: 0.42, ease: EASE_SLIDE } },
};

const MENU_PLACES: Variants = {
  shut: { opacity: 0, y: -12, transition: { duration: 0.16, ease: EASE_OUT } },
  open: { opacity: 1, y: 0, transition: { duration: 0.34, ease: EASE_OUT } },
};

const MENU_STILL: Variants = {
  shut: { opacity: 0, transition: { duration: 0.08 } },
  open: { opacity: 1, transition: { duration: 0.12 } },
};

const LINK = "text-[0.9375rem]";

/**
 * The bar held across the top of every page of Valence's sites, full width, clear over the page's
 * opening while it sits at its top and filling in solid over the first stretch of scrolling: along
 * its top any banner it is handed, and under it Valence's mark and name leading home, the home page
 * and each section of the sites, and the source with how many people have starred it and the
 * Discord at the far end. Resting on or clicking a section opens a card beneath the bar with every
 * place in it beside a short word on the section over a still, dithered wash of its own colours,
 * sliding one section out and the next in as the pointer moves along. Narrow screens fold every
 * place into a menu of names two across, short enough to fit a phone whole, which slides
 * down out of the bar and folds back up into it, and which a tap outside it shuts. A place on the site it is drawn on opens through that site's own link, and a
 * place on a sister site by its address. Whoever asked for stillness sees every change as a fade.
 *
 * @param here - Which site the bar is on.
 * @param pathname - The path of the page open now, to mark the section it belongs to.
 * @param InSiteLink - How that site links to one of its own pages.
 * @param starCount - How many people have starred the project, where it is known.
 * @param banner - A strip across the top of the bar, which on a phone scrolls away with the page.
 * @param tools - What the site sets at the far end of the bar before the source and the Discord.
 * @param isShown - Whether it has faded in.
 * @param hasSpacer - Whether it holds its own height in the page beneath it.
 * @param isOverHero - Whether the page opens on the blues, which the bar is set light against until it fills in.
 */
const SiteNav = ({
  here,
  pathname,
  InSiteLink,
  starCount,
  banner,
  tools,
  isShown = true,
  hasSpacer = false,
  isOverHero = true,
}: SiteNavProps) => {
  const isStill = useReducedMotionConfig() === true;
  const [openId, setOpenIdNow] = useState<string | null>(null);
  const [direction, setDirection] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { measureRef, height } = useFitHeight();
  const { measureRef: barRef, height: barHeight } = useFitHeight();

  const setOpenId = (id: string | null) => {
    const from = NAV_GROUPS.findIndex((candidate) => candidate.id === openId);
    const to = NAV_GROUPS.findIndex((candidate) => candidate.id === id);

    setDirection(from === -1 || to === -1 ? 0 : Math.sign(to - from));
    setOpenIdNow(id);
  };
  const headerRef = useRef<HTMLElement>(null);
  const timer = useRef<number | null>(null);
  const isHoverOpened = useRef(false);
  const { clear, containerRef, follow, moveTo, rect } = useSlidingHighlight();
  const group = NAV_GROUPS.find((candidate) => candidate.id === openId) ?? null;
  const { scrollY } = usePageScroll();
  const [isScrolled, setIsScrolled] = useState(false);
  const fill = useTransform(scrollY, [0, FILLED_AT_PX], [0, 1]);

  useMotionValueEvent(scrollY, "change", (at) => {
    setIsScrolled(at > FILLED_AT_PX / 2);
  });

  const isOn = (target: NavTarget) => {
    const destination = whereTo(target, here);

    if (pathname === undefined || !destination.isOnSite) {
      return false;
    }

    return destination.to === "/"
      ? pathname === "/"
      : pathname === destination.to || pathname.startsWith(`${destination.to}/`);
  };

  const cancel = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const openSoon = (id: string) => {
    cancel();

    if (openId !== null) {
      isHoverOpened.current = id !== openId;
      setOpenId(id);

      return;
    }

    timer.current = window.setTimeout(() => {
      isHoverOpened.current = true;
      setOpenId(id);
    }, OPEN_INTENT_MS);
  };

  const closeSoon = () => {
    cancel();
    timer.current = window.setTimeout(() => {
      setOpenId(null);
    }, CLOSE_GRACE_MS);
  };

  const close = () => {
    cancel();
    setOpenId(null);
    setIsMenuOpen(false);
  };

  const closeOnBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      cancel();
      setOpenId(null);
    }
  };

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (timer.current !== null) {
          window.clearTimeout(timer.current);
          timer.current = null;
        }
        setDirection(0);
        setOpenIdNow(null);
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) {
      return undefined;
    }

    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && headerRef.current?.contains(event.target) === false) {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("pointerdown", closeOutside);

    return () => {
      window.removeEventListener("pointerdown", closeOutside);
    };
  }, [isMenuOpen]);

  return (
    <>
      {hasSpacer ? (
        <div
          aria-hidden
          className="shrink-0"
          style={{ height: barHeight === null ? "4rem" : `${barHeight.toString()}px` }}
        />
      ) : null}
      <header
        ref={headerRef}
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-40 motion-safe:transition-opacity motion-safe:delay-[300ms] motion-safe:duration-[700ms] motion-safe:ease-out",
          banner === undefined ? undefined : "max-sm:sticky max-sm:-top-11 max-sm:h-0",
          isShown ? "opacity-100" : "opacity-0 motion-reduce:opacity-100",
        )}
      >
        <div
          className="pointer-events-auto relative isolate w-full"
          onMouseEnter={cancel}
          onMouseLeave={closeSoon}
          onBlur={closeOnBlur}
        >
          <motion.div
            aria-hidden
            style={{ opacity: fill }}
            className="absolute inset-0 -z-10 border-b border-border bg-[var(--home-back)]"
          />
          <div
            aria-hidden
            className={cn(
              "absolute inset-0 -z-10 border-b border-border bg-[var(--home-back)] transition-opacity lg:hidden",
              isMenuOpen
                ? "opacity-100 duration-150 ease-out"
                : "opacity-0 duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:duration-100",
            )}
          />
          <div ref={barRef}>
            {banner === undefined ? null : <div className="h-11">{banner}</div>}
            <div
              className={cn(
                "flex h-16 items-center gap-4 px-5",
                isOverHero && !isScrolled && !isMenuOpen ? ON_DARK : undefined,
              )}
            >
              <NavLink
                target={HOME}
                here={here}
                InSiteLink={InSiteLink}
                onClick={close}
                className="flex items-center gap-2 rounded-tile px-2 text-[1.0625rem] font-semibold tracking-[-0.01em] text-text no-underline focus-visible:[outline:var(--focus-ring)]"
              >
                <StackingMark className="h-[1.375rem] text-text" />
                {t("common.valence")}
              </NavLink>

              <nav aria-label={t("common.valence")} className="ms-4 hidden lg:block">
                <ul className="flex items-center">
                  <li>
                    <NavLink
                      target={HOME}
                      here={here}
                      InSiteLink={InSiteLink}
                      onPointerEnter={closeSoon}
                      className={cn(
                        buttonStyles({ variant: "subtle" }),
                        LINK,
                        QUIET,
                        "text-text no-underline",
                      )}
                    >
                      {t("common.home")}
                    </NavLink>
                  </li>
                  {NAV_GROUPS.map((section) => {
                    const isOpen = openId === section.id;

                    return (
                      <li key={section.id}>
                        <Button
                          variant="subtle"
                          aria-expanded={isOpen}
                          aria-controls="site-nav-panel"
                          className={cn(
                            LINK,
                            QUIET,
                            isOpen || section.items.some(isOn) ? "text-text" : undefined,
                          )}
                          onMouseEnter={() => {
                            openSoon(section.id);
                          }}
                          onClick={() => {
                            cancel();
                            const isKept = isOpen && isHoverOpened.current;
                            isHoverOpened.current = false;
                            setOpenId(isOpen && !isKept ? null : section.id);
                          }}
                        >
                          {t(section.label)}
                          <motion.span
                            aria-hidden
                            className="flex opacity-60"
                            animate={{ rotate: isOpen ? 180 : 0 }}
                            transition={
                              isStill ? { duration: 0 } : { duration: 0.2, ease: EASE_OUT }
                            }
                          >
                            <Icon of={ChevronDownIcon} size={17} />
                          </motion.span>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="ms-auto flex min-w-0 items-center gap-1.5">
                {tools}
                <ThemeToggle />
                <Button
                  variant="ghost"
                  icon={GITHUB}
                  label={t("ui.siteFooter.viewTheSourceOnGitHub")}
                  aria-label={t("ui.siteFooter.viewTheSourceOnGitHub")}
                  tooltip
                  className={cn(LINK, "hidden sm:inline-flex")}
                  onClick={() => {
                    window.open(VALENCE_REPOSITORY_URL, "_blank", "noopener,noreferrer");
                  }}
                >
                  {starCount === null ? null : STAR_COUNT_FORMAT.format(starCount)}
                </Button>
                <Button
                  variant="ghost"
                  icon={DISCORD}
                  label={t("ui.siteFooter.joinTheDiscord")}
                  className="hidden sm:inline-flex"
                  onClick={() => {
                    window.open(DISCORD_URL, "_blank", "noopener,noreferrer");
                  }}
                />
                <NavLink
                  target={GET_STARTED}
                  here={here}
                  InSiteLink={InSiteLink}
                  onClick={close}
                  className={cn(
                    buttonStyles({ variant: "primary" }),
                    LINK,
                    "ms-1.5 hidden no-underline sm:inline-flex",
                  )}
                >
                  {t("ui.siteFooter.getStarted")}
                </NavLink>
                <Button
                  variant="ghost"
                  icon={isMenuOpen ? XIcon : MenuIcon}
                  label={t("ui.siteNav.navigation")}
                  className="lg:hidden"
                  aria-expanded={isMenuOpen}
                  aria-controls="site-mobile-nav"
                  onClick={() => {
                    cancel();
                    setOpenId(null);
                    setIsMenuOpen((isOpen) => !isOpen);
                  }}
                />
              </div>
            </div>
          </div>

          <AnimatePresence>
            {isMenuOpen ? (
              <motion.nav
                key="site-mobile-nav"
                id="site-mobile-nav"
                aria-label={t("ui.siteNav.mobileNavigation")}
                variants={isStill ? MENU_STILL : MENU}
                initial="shut"
                animate="open"
                exit="shut"
                className="overflow-hidden lg:hidden"
              >
                <motion.div
                  variants={isStill ? MENU_STILL : MENU_PLACES}
                  className={cn(
                    "flex flex-col gap-3 overflow-y-auto overscroll-contain px-4 pb-5",
                    banner === undefined
                      ? "max-h-[calc(100dvh-4rem)]"
                      : "max-h-[calc(100dvh-6.75rem)]",
                  )}
                >
                  {NAV_GROUPS.map((section, at) => (
                    <section key={section.id} aria-label={t(section.label)}>
                      <p className="px-2.5 pb-1 text-[0.8125rem] font-medium text-muted">
                        {t(section.label)}
                      </p>
                      <div className="grid grid-cols-2 gap-1">
                        {(at === 0 ? [HOME_PLACE, ...section.items] : section.items).map(
                          (place) => (
                            <MenuPlace
                              key={place.label}
                              place={place}
                              here={here}
                              InSiteLink={InSiteLink}
                              isOpenNow={isOn(place)}
                              onChoose={close}
                            />
                          ),
                        )}
                      </div>
                    </section>
                  ))}
                  <NavLink
                    target={GET_STARTED}
                    here={here}
                    InSiteLink={InSiteLink}
                    onClick={close}
                    className={cn(
                      buttonStyles({ variant: "primary", size: "lg" }),
                      "mx-2.5 mt-2 shrink-0 no-underline sm:hidden",
                    )}
                  >
                    {t("ui.siteFooter.getStarted")}
                  </NavLink>
                </motion.div>
              </motion.nav>
            ) : null}
          </AnimatePresence>

          <AnimatePresence>
            {group === null ? null : (
              <motion.div
                key="site-nav-panel"
                id="site-nav-panel"
                initial={isStill ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={isStill ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: isStill ? 0.12 : 0.2, ease: EASE_OUT }}
                className="absolute start-5 top-full hidden w-[min(64rem,calc(100%-2.5rem))] origin-top-left pt-2 lg:block"
              >
                <motion.div
                  initial={false}
                  animate={{ height: height ?? "auto" }}
                  transition={isStill ? { duration: 0 } : { duration: 0.3, ease: EASE_OUT }}
                  className="box-content grid overflow-hidden rounded-panel border border-border bg-frame [box-shadow:var(--shadow-raise)]"
                >
                  <AnimatePresence initial={false} custom={direction}>
                    <motion.section
                      key={group.id}
                      ref={measureRef}
                      aria-label={t(group.label)}
                      custom={direction}
                      variants={isStill ? STILL : SECTION}
                      initial="hidden"
                      animate="shown"
                      exit="gone"
                      className="col-start-1 row-start-1 grid grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)] gap-3 self-start p-3"
                    >
                      <div
                        ref={containerRef}
                        className="relative grid content-start gap-x-2 gap-y-1 p-1 lg:grid-cols-2"
                        onPointerMove={follow}
                        onPointerLeave={clear}
                      >
                        <HoverHighlight rect={rect} />
                        {group.items.map((item) => (
                          <motion.div
                            key={item.label}
                            data-highlight={item.label}
                            variants={isStill ? STILL : ENTRY}
                            className="grid"
                          >
                            <NavEntry
                              item={item}
                              here={here}
                              InSiteLink={InSiteLink}
                              onChoose={close}
                              onAim={() => {
                                moveTo(item.label);
                              }}
                            />
                          </motion.div>
                        ))}
                      </div>

                      <motion.div
                        variants={isStill ? STILL : ENTRY}
                        className={cn(
                          "relative isolate flex min-h-[13rem] flex-col justify-end gap-2 overflow-hidden rounded-tile p-5",
                          INKED_GROUPS.has(group.id)
                            ? "[--color-text:var(--home-ink)]"
                            : "[--color-text:var(--color-white)]",
                        )}
                      >
                        <DitherGradient
                          isShown
                          isFrozen
                          stops={NAV_HUES[group.id]}
                          className="absolute inset-0 -z-10"
                        />
                        <p className="text-sm font-semibold text-text/80">{t(group.eyebrow)}</p>
                        <p className="text-pretty text-lg font-medium leading-[1.375] tracking-[-0.01em] text-text">
                          {t(group.blurb)}
                        </p>
                      </motion.div>
                    </motion.section>
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </>
  );
};

SiteNav.displayName = "SiteNav";

export { SiteNav };
