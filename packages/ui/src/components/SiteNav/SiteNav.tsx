import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FocusEvent } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotionConfig,
} from 'motion/react';
import {
  ChevronDown as ChevronDownIcon,
  Home as HomeIcon,
  Menu as MenuIcon,
} from '@keyline-icons/react/fill';
import { DISCORD_URL } from '@ValenceCore/project/DISCORD_URL';
import { VALENCE_REPOSITORY_URL } from '@ValenceCore/project/VALENCE_REPOSITORY_URL';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { StackingMark } from '@ValenceUI/StackingMark';
import { Button } from '@ValenceUI/Button';
import { buttonStyles } from '@ValenceUI/Button/buttonStyles';
import { HoverHighlight } from '@ValenceUI/HoverHighlight';
import { Icon } from '@ValenceUI/Icon';
import { letterArrival, popArrival } from '@ValenceUI/animations/reveal';
import { cn } from '@ValenceUI/cn';
import { useSlidingHighlight } from '@ValenceUI/useSlidingHighlight';
import { NAV_GROUPS } from '@ValenceUI/SiteNav/NAV_GROUPS';
import { useFitHeight } from '@ValenceUI/SiteNav/useFitHeight';
import { whereTo } from '@ValenceUI/SiteNav/whereTo';
import { NavLink } from '@ValenceUI/SiteNav/NavLink';
import { NavEntry } from '@ValenceUI/SiteNav/NavEntry';
import { say } from '@ValenceI18n/say';
import { NavPanel } from './components/NavPanel/NavPanel';
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle';
import { useSiteTheme } from './components/ThemeToggle/useSiteTheme';
import type { NavGroup, NavTarget, SiteNavProps } from './SiteNav.types';
import { usePageScroll } from '@ValenceUI/usePageScroll';

const HOME = { site: 'landing', path: '/' } as const satisfies NavTarget;

const SOCIAL_BUTTON = 'hidden items-center gap-2 text-[0.9375rem] font-medium sm:inline-flex';

const QUICK_START = { site: 'docs', path: '/start/quick-start' } as const satisfies NavTarget;

const ON_HERO =
  '[--color-text:var(--color-on-scrim)] [--color-foreground:var(--color-on-scrim)] [--color-text-muted:color-mix(in_oklab,var(--color-on-scrim)_74%,transparent)] [--color-border:color-mix(in_oklab,white_22%,transparent)] [--surface-line:color-mix(in_oklab,white_16%,transparent)] [--surface-hover:color-mix(in_oklab,white_14%,transparent)] [--surface-active:color-mix(in_oklab,white_22%,transparent)]';

const SOCIAL_LINKS = [
  { href: VALENCE_REPOSITORY_URL, mark: 'github', label: 'ui.siteFooter.viewTheSourceOnGitHub' },
  { href: DISCORD_URL, mark: 'discord', label: 'ui.siteFooter.joinTheDiscord' },
] as const;

const STAR_COUNT_FORMAT = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const WORDMARK_LEAD = 0.18;

const LETTER_STEP = 0.03;

const LINKS_LEAD = 0.12;

const SOCIAL_LEAD = 0.42;

const STEP = 0.05;

const RELEASE_FOLDS_PAST_PX = 24;

const OPEN_INTENT_MS = 70;

const ARRIVALS_SETTLE_MS = 900;

const CLOSE_GRACE_MS = 140;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const GROW = { duration: 0.42, ease: EASE_OUT } as const;

const SHRINK = { duration: 0.28, ease: EASE_OUT } as const;

const STILL = { duration: 0 } as const;

const FADE = { duration: 0.2, ease: 'easeOut' } as const;

/**
 * The bar every page of Valence's websites carries. Resting on a section grows the bar itself
 * downward into a full-width panel for that section, dimming the page behind it; moving along the
 * bar slides one section out and the next in from the side the pointer travelled, while the panel
 * eases to the new height. Narrow screens fold every section into the same growing surface behind a
 * menu button. Reduced motion keeps every change to a short fade. A place on the site it is drawn
 * on opens through that site's own link; a place on a sister site opens by its address.
 *
 * The bar is fixed rather than sticky, over a spacer that keeps its resting height, so the banner
 * folding away or a section opening changes the bar alone and never moves the page beneath.
 *
 * @param here - Which site the bar is on.
 * @param pathname - The path of the page open now, to mark the section it belongs to.
 * @param InSiteLink - How that site links to one of its own pages.
 * @param starCount - How many people have starred the project, where it is known.
 * @param banner - A line across the top of the bar, folded away once the page scrolls.
 * @param dock - What runs across the top of the bar in the row the banner folds out of.
 */
const SiteNav = ({
  here,
  pathname,
  InSiteLink,
  starCount,
  banner,
  dock,
  isOverHero = false,
}: SiteNavProps) => {
  const isStill = useReducedMotionConfig() === true;
  const { scrollY } = usePageScroll();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isReleaseOpen, setIsReleaseOpen] = useState(true);
  const [isPanelShut, setIsPanelShut] = useState(true);

  useMotionValueEvent(scrollY, 'change', (at) => {
    const isPast = at > RELEASE_FOLDS_PAST_PX;

    setIsScrolled(isPast);

    if (isPast) {
      setIsReleaseOpen(false);
    }
  });

  const isOn = (target: NavTarget) => {
    const destination = whereTo(target, here);

    if (!destination.isOnSite) {
      return false;
    }

    return destination.to === '/'
      ? pathname === '/'
      : pathname === destination.to || pathname.startsWith(`${destination.to}/`);
  };
  const groupIsOn = (group: NavGroup) => group.items.some(isOn);

  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [direction, setDirection] = useState(0);
  const [showing, setShowing] = useState(0);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const activeGroup = NAV_GROUPS.find((group) => group.id === activeGroupId) ?? null;
  const theme = useSiteTheme();
  const isExpanded = activeGroup !== null || isMobileOpen;
  const onHero =
    isOverHero && theme === 'dark' && !isScrolled && !isMobileOpen ? ON_HERO : undefined;

  const [panelHeight, setPanelHeight] = useState(0);
  const { measureRef: mobileMeasureRef, height: mobileHeight } = useFitHeight();
  const { measureRef: headerMeasureRef, height: headerHeight } = useFitHeight();
  const timerRef = useRef<number | null>(null);
  const activeRef = useRef<string | null>(null);
  const openedByHoverRef = useRef(false);
  const isPointerInLinksRef = useRef(false);
  const {
    clear: clearNavHighlight,
    containerRef: navHighlightRef,
    follow: followNavHighlight,
    moveTo: moveNavHighlightTo,
    rect: navHighlightRect,
  } = useSlidingHighlight();

  const cancelTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const showGroup = (id: string | null) => {
    cancelTimer();

    const current = activeRef.current;

    if (id === current) {
      return;
    }

    const from = NAV_GROUPS.findIndex((group) => group.id === current);
    const to = NAV_GROUPS.findIndex((group) => group.id === id);

    activeRef.current = id;
    setDirection(current === null || id === null ? 0 : Math.sign(to - from));
    setShowing((count) => count + 1);
    setActiveGroupId(id);
  };

  const aimAtGroup = (id: string) => {
    moveNavHighlightTo(id);

    if (activeRef.current !== null) {
      if (activeRef.current !== id) {
        showGroup(id);
        openedByHoverRef.current = true;
      }

      return;
    }

    cancelTimer();
    timerRef.current = window.setTimeout(() => {
      showGroup(id);
      openedByHoverRef.current = true;
    }, OPEN_INTENT_MS);
  };

  /**
   * Opens a section somebody clicked, or shuts it on a second click. A section that resting on it
   * has just opened stays open: the click that follows a hover is meant to open it, and taking it
   * as a second click shut the panel the moment it appeared.
   *
   * @param id - The section clicked.
   */
  const clickGroup = (id: string) => {
    if (activeRef.current === id && openedByHoverRef.current) {
      openedByHoverRef.current = false;
      cancelTimer();
      return;
    }

    openedByHoverRef.current = false;
    showGroup(activeRef.current === id ? null : id);
  };

  const closeSoon = () => {
    cancelTimer();
    timerRef.current = window.setTimeout(() => {
      showGroup(null);
    }, CLOSE_GRACE_MS);
  };

  const closeAll = () => {
    showGroup(null);
    setIsMobileOpen(false);
  };

  const closeOnBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      showGroup(null);
    }
  };

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }

        activeRef.current = null;
        setDirection(0);
        setActiveGroupId(null);
        setIsMobileOpen(false);
      }
    };

    window.addEventListener('keydown', closeOnEscape);

    return () => {
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const heightTransition = isStill ? STILL : isExpanded ? GROW : SHRINK;
  const openHeight = isMobileOpen ? (mobileHeight ?? 0) : activeGroup === null ? 0 : panelHeight;

  const restingHighlight = isOn(HOME)
    ? 'home'
    : (NAV_GROUPS.find((group) => groupIsOn(group))?.id ?? null);

  const settleNavHighlight = () => {
    const settleOn = activeRef.current ?? restingHighlight;

    if (settleOn === null) {
      clearNavHighlight();
    } else {
      moveNavHighlightTo(settleOn);
    }
  };

  const settleRef = useRef(settleNavHighlight);

  useLayoutEffect(() => {
    settleRef.current = settleNavHighlight;
  });

  useEffect(() => {
    if (!isPointerInLinksRef.current) {
      settleRef.current();
    }
  }, [activeGroupId, restingHighlight]);

  useEffect(() => {
    const settleOnceArrived = window.setTimeout(() => {
      if (!isPointerInLinksRef.current) {
        settleRef.current();
      }
    }, ARRIVALS_SETTLE_MS);
    const settleOnResize = () => {
      if (!isPointerInLinksRef.current) {
        settleRef.current();
      }
    };

    window.addEventListener('resize', settleOnResize);

    return () => {
      window.clearTimeout(settleOnceArrived);
      window.removeEventListener('resize', settleOnResize);
    };
  }, []);

  const isResting = isReleaseOpen && isPanelShut && !isScrolled && !isExpanded;

  useEffect(() => {
    if (isExpanded) {
      setIsPanelShut(false);
    }
  }, [isExpanded]);

  useLayoutEffect(() => {
    if (isResting && headerHeight !== null && headerHeight > 0) {
      document.documentElement.style.setProperty('--site-nav', `${headerHeight.toString()}px`);
    }
  }, [headerHeight, isResting]);

  return (
    <>
      <div aria-hidden className="h-[var(--site-nav,6.5rem)] shrink-0" />
      <header
        ref={headerMeasureRef}
        className="fixed end-[var(--page-frame,0px)] start-[var(--page-frame,0px)] top-[var(--page-frame,0px)] z-40 flex flex-col motion-safe:transition-[top,inset-inline-start,inset-inline-end] motion-safe:duration-[500ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]"
      >
        <AnimatePresence>
          {isExpanded ? (
            <motion.div
              key="site-nav-scrim"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={FADE}
              className="fixed inset-0 -z-10 bg-[color-mix(in_oklab,var(--color-background)_45%,transparent)] backdrop-blur-[6px] backdrop-saturate-50"
              onClick={closeAll}
            />
          ) : null}
        </AnimatePresence>

        <div
          className={cn(
            'w-full border-b transition-[background-color,border-color,backdrop-filter] duration-300 ease-[var(--ease-out)]',
            isScrolled || isMobileOpen
              ? 'border-border bg-[color-mix(in_oklab,var(--color-surface)_88%,transparent)] backdrop-blur-md'
              : 'border-transparent bg-transparent',
          )}
        >
          <motion.nav
            aria-label={say('common.valence')}
            onMouseEnter={cancelTimer}
            onMouseLeave={closeSoon}
            onBlur={closeOnBlur}
            className={cn(
              'relative grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 overflow-hidden px-5 py-3 sm:gap-x-10 sm:px-8 lg:px-12',
            )}
          >
            {banner === undefined ? null : (
              <motion.div
                initial={false}
                animate={isScrolled ? { height: 0, opacity: 0 } : { height: 'auto', opacity: 1 }}
                transition={isStill ? STILL : isScrolled ? SHRINK : GROW}
                onAnimationComplete={() => {
                  if (!isScrolled) {
                    setIsReleaseOpen(true);
                  }
                }}
                className={cn('col-span-full grid grid-cols-subgrid overflow-hidden', onHero)}
              >
                {banner}
                <span aria-hidden className="col-span-full mb-2 mt-1 h-px bg-border/60" />
              </motion.div>
            )}

            {dock}

            <NavLink
              target={HOME}
              here={here}
              InSiteLink={InSiteLink}
              className={cn(
                'relative z-10 flex items-baseline gap-[0.25em] justify-self-start rounded-md text-[1.5rem] no-underline outline-none focus-visible:focus-ring',
                onHero,
              )}
              onClick={closeAll}
            >
              <motion.span className="flex text-text" {...popArrival(0, isStill)}>
                <StackingMark className="h-[1cap]" />
              </motion.span>
              <span className="sr-only">{say('common.valence')}</span>
              <span
                aria-hidden
                className="flex whitespace-pre font-wordmark font-[800] tracking-[-0.045em] text-text"
              >
                {[...say('common.valence')].map((letter, at) => (
                  <motion.span
                    key={`${letter}-${at.toString()}`}
                    className="inline-block"
                    {...letterArrival(WORDMARK_LEAD + at * LETTER_STEP, isStill)}
                  >
                    {letter}
                  </motion.span>
                ))}
              </span>
            </NavLink>

            <div
              ref={navHighlightRef}
              className={cn(
                'relative z-10 hidden min-w-0 items-center justify-start gap-1 sm:flex',
                onHero,
              )}
              onPointerEnter={() => {
                isPointerInLinksRef.current = true;
              }}
              onPointerMove={followNavHighlight}
              onPointerLeave={() => {
                isPointerInLinksRef.current = false;
                settleNavHighlight();
              }}
            >
              <HoverHighlight rect={navHighlightRect} radius="md" />

              <motion.span
                data-highlight="home"
                className="relative flex"
                {...popArrival(LINKS_LEAD - STEP, isStill)}
              >
                <NavLink
                  target={HOME}
                  here={here}
                  InSiteLink={InSiteLink}
                  onPointerEnter={() => {
                    moveNavHighlightTo('home');
                    closeSoon();
                  }}
                  onFocus={() => {
                    moveNavHighlightTo('home');
                    showGroup(null);
                  }}
                  className={cn(
                    buttonStyles({ variant: 'subtle', size: 'md' }),
                    'relative z-10 text-[0.9375rem] font-medium no-underline',
                    isOn(HOME) ? 'text-text' : 'text-text-muted hover-hover:hover:text-text',
                  )}
                  onClick={closeAll}
                >
                  {say('common.home')}
                </NavLink>
              </motion.span>

              {NAV_GROUPS.map((group, at) => {
                const isActive = activeGroupId === group.id;

                return (
                  <motion.span
                    key={group.id}
                    className="relative flex"
                    {...popArrival(LINKS_LEAD + at * STEP, isStill)}
                  >
                    <Button
                      variant="subtle"
                      size="md"
                      data-highlight={group.id}
                      aria-expanded={isActive}
                      aria-controls="site-nav-panel"
                      className={cn(
                        'relative z-10 gap-1.5 text-[0.9375rem] font-medium',
                        isActive || groupIsOn(group)
                          ? 'text-text'
                          : 'text-text-muted hover-hover:hover:text-text',
                      )}
                      onMouseEnter={() => {
                        aimAtGroup(group.id);
                      }}
                      onFocus={() => {
                        moveNavHighlightTo(group.id);
                      }}
                      onClick={() => {
                        clickGroup(group.id);
                      }}
                    >
                      {say(group.label)}
                      <motion.span
                        aria-hidden
                        className="flex opacity-60"
                        animate={{ rotate: isActive ? 180 : 0 }}
                        transition={isStill ? STILL : GROW}
                      >
                        <Icon of={ChevronDownIcon} size={12} />
                      </motion.span>
                    </Button>
                  </motion.span>
                );
              })}
            </div>

            <div
              className={cn(
                'relative z-10 col-start-3 flex items-center gap-1 justify-self-end',
                onHero,
              )}
            >
              <motion.span className="flex" {...popArrival(SOCIAL_LEAD - STEP, isStill)}>
                <ThemeToggle />
              </motion.span>

              <motion.span className="hidden sm:flex" {...popArrival(SOCIAL_LEAD, isStill)}>
                <Button
                  variant="ghost"
                  size="md"
                  label={say('ui.siteFooter.viewTheSourceOnGitHub')}
                  className={cn(SOCIAL_BUTTON, 'text-text')}
                  onClick={() => {
                    window.open(VALENCE_REPOSITORY_URL, '_blank', 'noopener,noreferrer');
                  }}
                >
                  <BrandGlyph of="github" size={18} />
                  {starCount === null ? null : <span>{STAR_COUNT_FORMAT.format(starCount)}</span>}
                </Button>
              </motion.span>

              <motion.span className="hidden sm:flex" {...popArrival(SOCIAL_LEAD + STEP, isStill)}>
                <Button
                  variant="ghost"
                  size="md"
                  label={say('ui.siteFooter.joinTheDiscord')}
                  className={cn(SOCIAL_BUTTON, 'text-text')}
                  onClick={() => {
                    window.open(DISCORD_URL, '_blank', 'noopener,noreferrer');
                  }}
                >
                  {say('screens.adminArea.webhookFields.discord')}
                </Button>
              </motion.span>

              <motion.span
                className="ms-2 hidden sm:flex"
                {...popArrival(SOCIAL_LEAD + STEP * 2, isStill)}
              >
                <NavLink
                  target={QUICK_START}
                  here={here}
                  InSiteLink={InSiteLink}
                  onClick={closeAll}
                  className={cn(
                    buttonStyles({ variant: 'bare', size: 'none' }),
                    'inline-flex h-9 items-center rounded-[0.625rem] border border-[var(--color-night-edge)] bg-[var(--color-night)] px-4 text-[0.9375rem] font-medium text-[var(--color-on-night)] no-underline shadow-[var(--shadow-lifted)] transition-colors hover:bg-[var(--color-night-hover)]',
                  )}
                >
                  {say('ui.siteFooter.getStarted')}
                </NavLink>
              </motion.span>

              <Button
                variant="ghost"
                size="md"
                label={say('ui.siteNav.navigation')}
                isIconOnly
                className="sm:hidden"
                aria-expanded={isMobileOpen}
                aria-controls="site-mobile-nav"
                onClick={() => {
                  setIsMobileOpen((open) => !open);
                  showGroup(null);
                }}
              >
                <Icon of={MenuIcon} size={18} />
              </Button>
            </div>

            <motion.div
              id="site-nav-panel"
              initial={false}
              animate={{ height: openHeight }}
              transition={heightTransition}
              onAnimationComplete={() => {
                if (!isExpanded) {
                  setIsPanelShut(true);
                }
              }}
              className="relative z-10 col-span-full grid grid-cols-subgrid overflow-hidden"
            >
              <div className="col-start-2 col-end-4 hidden grid-cols-1 sm:grid">
                <AnimatePresence initial={false} custom={direction}>
                  {activeGroup === null ? null : (
                    <NavPanel
                      key={`${activeGroup.id}-${showing.toString()}`}
                      group={activeGroup}
                      here={here}
                      InSiteLink={InSiteLink}
                      direction={direction}
                      onChoose={closeAll}
                      onMeasure={setPanelHeight}
                    />
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence initial={false}>
                {isMobileOpen ? (
                  <motion.div
                    ref={mobileMeasureRef}
                    key="site-mobile-nav"
                    id="site-mobile-nav"
                    role="navigation"
                    aria-label={say('ui.siteNav.mobileNavigation')}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={FADE}
                    className="col-span-full row-start-1 flex max-h-[calc(100dvh-7rem)] flex-col gap-1 self-start overflow-y-auto pb-2 pt-4 sm:hidden"
                  >
                    <NavLink
                      target={HOME}
                      here={here}
                      InSiteLink={InSiteLink}
                      onClick={closeAll}
                      className="grid grid-cols-[1.5rem_1fr] items-center gap-3 rounded-xl p-3 no-underline outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] hover-hover:hover:bg-[var(--surface-hover)] focus-visible:focus-ring"
                    >
                      <span className="flex items-center justify-center text-accent">
                        <Icon of={HomeIcon} size={18} />
                      </span>
                      <span className="text-base font-semibold text-text">
                        {say('common.home')}
                      </span>
                    </NavLink>

                    {NAV_GROUPS.map((group) => (
                      <section
                        key={group.id}
                        aria-label={say(group.label)}
                        className="mt-2 border-t border-border/60 pt-3"
                      >
                        <p className="px-3 pb-1 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-text-muted">
                          {say(group.label)}
                        </p>
                        <div className="flex flex-col gap-1">
                          {group.items.map((item) => (
                            <NavEntry
                              key={item.label}
                              item={item}
                              here={here}
                              InSiteLink={InSiteLink}
                              size="menu"
                              onChoose={closeAll}
                            />
                          ))}
                        </div>
                      </section>
                    ))}

                    <div className="mt-2 grid gap-1 border-t border-border/60 pt-3">
                      {SOCIAL_LINKS.map((social) => (
                        <Button
                          key={social.href}
                          variant="bare"
                          size="none"
                          className="grid grid-cols-[1.5rem_1fr] justify-start gap-3 rounded-xl p-3 text-start"
                          onClick={() => {
                            closeAll();
                            window.open(social.href, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          <span className="flex items-center justify-center text-accent">
                            <BrandGlyph of={social.mark} size={18} />
                          </span>
                          <span className="self-center text-base font-semibold text-text">
                            {say(social.label)}
                          </span>
                        </Button>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
          </motion.nav>
        </div>
      </header>
    </>
  );
};

SiteNav.displayName = 'SiteNav';

export { SiteNav };
