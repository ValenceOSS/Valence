import { useEffect, useRef, useState } from 'react';
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle';
import type { FocusEvent } from 'react';
import type { Variants } from 'motion/react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useTransform,
  useReducedMotionConfig,
} from 'motion/react';
import { ChevronDown as ChevronDownIcon, Menu as MenuIcon } from '@keyline-icons/react/fill';
import { DISCORD_URL } from '@ValenceCore/project/DISCORD_URL';
import { VALENCE_REPOSITORY_URL } from '@ValenceCore/project/VALENCE_REPOSITORY_URL';
import { say } from '@ValenceI18n/say';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Button } from '@ValenceUI/Button';
import { buttonStyles } from '@ValenceUI/Button/buttonStyles';
import { cn } from '@ValenceUI/cn';
import { DitherGradient } from '@ValenceUI/DitherGradient';
import { HoverHighlight } from '@ValenceUI/HoverHighlight';
import { Icon } from '@ValenceUI/Icon';
import { NAV_GROUPS } from '@ValenceUI/SiteNav/NAV_GROUPS';
import { NAV_HUES } from '@ValenceUI/SiteNav/NAV_HUES';
import { INKED_GROUPS } from '@ValenceUI/SiteNav/INKED_GROUPS';
import { NavEntry } from '@ValenceUI/SiteNav/NavEntry';
import { NavLink } from '@ValenceUI/SiteNav/NavLink';
import { useFitHeight } from '@ValenceUI/SiteNav/useFitHeight';
import { whereTo } from '@ValenceUI/SiteNav/whereTo';
import { StackingMark } from '@ValenceUI/StackingMark';
import { usePageScroll } from '@ValenceUI/usePageScroll';
import { useSlidingHighlight } from '@ValenceUI/useSlidingHighlight';
import type { NavTarget, SiteNavProps } from './SiteNav.types';

const HOME = { site: 'landing', path: '/' } as const satisfies NavTarget;

const GET_STARTED = { site: 'docs', path: '/start/introduction' } as const satisfies NavTarget;

const SOCIAL_LINKS = [
  { href: VALENCE_REPOSITORY_URL, mark: 'github', label: 'ui.siteFooter.viewTheSourceOnGitHub' },
  { href: DISCORD_URL, mark: 'discord', label: 'ui.siteFooter.joinTheDiscord' },
] as const;

const STAR_COUNT_FORMAT = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const FILLED_AT_PX = 80;

const ON_HERO =
  '[--color-text:var(--color-on-scrim)] [--color-text-muted:color-mix(in_oklab,var(--color-on-scrim)_74%,transparent)] [--surface-hover:color-mix(in_oklab,white_14%,transparent)] [--surface-active:color-mix(in_oklab,white_22%,transparent)] [--color-confirm:white] [--color-confirm-hover:var(--color-white-hover)] [--color-on-confirm:var(--color-on-white)]';

const OPEN_INTENT_MS = 70;

const CLOSE_GRACE_MS = 140;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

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

const LINK = 'relative z-10 text-[0.9375rem] font-medium';

/**
 * The bar held across the top of every page of Valence's sites, full width, clear over the page's
 * opening while it sits at its top and filling in solid over the first stretch of scrolling: along
 * its top any banner it is handed, and under it Valence's mark and name leading home, the home page
 * and each section of the sites, and the source with how many people have starred it and the
 * Discord at the far end. Resting on or clicking a section opens a card beneath the bar with every
 * place in it beside a short word on the section over a still, dithered wash of its own colours,
 * sliding one section out and the next in as the pointer moves along. Narrow screens fold every
 * place into a menu. A place on the site it is drawn on opens through that site's own link, and a
 * place on a sister site by its address. Whoever asked for stillness sees every change as a fade.
 *
 * @param here - Which site the bar is on.
 * @param pathname - The path of the page open now, to mark the section it belongs to.
 * @param InSiteLink - How that site links to one of its own pages.
 * @param starCount - How many people have starred the project, where it is known.
 * @param banner - A strip across the top of the bar.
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
  const timer = useRef<number | null>(null);
  const isHoverOpened = useRef(false);
  const { clear, containerRef, follow, moveTo, rect } = useSlidingHighlight();
  const group = NAV_GROUPS.find((candidate) => candidate.id === openId) ?? null;
  const { scrollY } = usePageScroll();
  const [isScrolled, setIsScrolled] = useState(false);
  const fill = useTransform(scrollY, [0, FILLED_AT_PX], [0, 1]);

  useMotionValueEvent(scrollY, 'change', (at) => {
    setIsScrolled(at > FILLED_AT_PX / 2);
  });

  const isOn = (target: NavTarget) => {
    const destination = whereTo(target, here);

    if (pathname === undefined || !destination.isOnSite) {
      return false;
    }

    return destination.to === '/'
      ? pathname === '/'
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
      if (event.key === 'Escape') {
        if (timer.current !== null) {
          window.clearTimeout(timer.current);
          timer.current = null;
        }
        setDirection(0);
        setOpenIdNow(null);
        setIsMenuOpen(false);
      }
    };

    window.addEventListener('keydown', closeOnEscape);

    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    };
  }, []);

  return (
    <>
      {hasSpacer ? (
        <div
          aria-hidden
          className="shrink-0"
          style={{ height: barHeight === null ? '4rem' : `${barHeight.toString()}px` }}
        />
      ) : null}
      <header
        className={cn(
          'pointer-events-none fixed inset-x-0 top-0 z-40 motion-safe:transition-opacity motion-safe:delay-[300ms] motion-safe:duration-[700ms] motion-safe:ease-out',
          isShown ? 'opacity-100' : 'opacity-0 motion-reduce:opacity-100',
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
            style={isMenuOpen ? { opacity: 1 } : { opacity: fill }}
            className="absolute inset-0 -z-10 border-b border-border bg-[var(--home-back)]"
          />
          <div ref={barRef}>
            {banner}
            <div
              className={cn(
                'flex h-16 items-center gap-4 px-5',
                isOverHero && !isScrolled && !isMenuOpen ? ON_HERO : undefined,
              )}
            >
              <NavLink
                target={HOME}
                here={here}
                InSiteLink={InSiteLink}
                onClick={close}
                className="flex items-center gap-2 rounded-lg ps-2 pe-2 text-[1.0625rem] font-semibold tracking-[-0.01em] text-text no-underline focus-visible:focus-ring"
              >
                <StackingMark className="h-[1.375rem] text-text" />
                {say('common.valence')}
              </NavLink>

              <nav aria-label={say('common.valence')} className="ms-4 hidden md:block">
                <ul className="flex items-center [--surface-active:transparent] [--surface-hover:transparent]">
                  <li>
                    <NavLink
                      target={HOME}
                      here={here}
                      InSiteLink={InSiteLink}
                      onPointerEnter={closeSoon}
                      className={cn(
                        buttonStyles({ variant: 'subtle', size: 'md' }),
                        LINK,
                        'text-text no-underline',
                      )}
                    >
                      {say('common.home')}
                    </NavLink>
                  </li>
                  {NAV_GROUPS.map((section) => {
                    const isOpen = openId === section.id;

                    return (
                      <li key={section.id}>
                        <Button
                          variant="subtle"
                          size="md"
                          aria-expanded={isOpen}
                          aria-controls="site-nav-panel"
                          className={cn(
                            LINK,
                            'gap-1',
                            isOpen || section.items.some(isOn)
                              ? 'text-text'
                              : 'text-text-muted hover-hover:hover:text-text',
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
                          {say(section.label)}
                          <motion.span
                            aria-hidden
                            className="flex opacity-60"
                            animate={{ rotate: isOpen ? 180 : 0 }}
                            transition={
                              isStill ? { duration: 0 } : { duration: 0.2, ease: EASE_OUT }
                            }
                          >
                            <Icon of={ChevronDownIcon} size={12} />
                          </motion.span>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="ms-auto flex min-w-0 items-center gap-1.5">
                {tools}
                <ThemeToggle className="text-text" />
                <Button
                  variant="ghost"
                  size="lg"
                  label={say('ui.siteFooter.viewTheSourceOnGitHub')}
                  className="hidden gap-2 text-[0.9375rem] font-medium text-text sm:inline-flex"
                  onClick={() => {
                    window.open(VALENCE_REPOSITORY_URL, '_blank', 'noopener,noreferrer');
                  }}
                >
                  <BrandGlyph of="github" size={18} />
                  {starCount === null ? null : <span>{STAR_COUNT_FORMAT.format(starCount)}</span>}
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  isIconOnly
                  label={say('ui.siteFooter.joinTheDiscord')}
                  className="hidden text-text sm:inline-flex"
                  onClick={() => {
                    window.open(DISCORD_URL, '_blank', 'noopener,noreferrer');
                  }}
                >
                  <BrandGlyph of="discord" size={18} />
                </Button>
                <NavLink
                  target={GET_STARTED}
                  here={here}
                  InSiteLink={InSiteLink}
                  onClick={close}
                  className={cn(
                    buttonStyles({ variant: 'confirm', size: 'md' }),
                    LINK,
                    'ms-1.5 hidden no-underline sm:inline-flex',
                  )}
                >
                  {say('ui.siteFooter.getStarted')}
                </NavLink>
                <Button
                  variant="ghost"
                  size="lg"
                  isIconOnly
                  label={say('ui.siteNav.navigation')}
                  className="text-text md:hidden"
                  aria-expanded={isMenuOpen}
                  aria-controls="site-mobile-nav"
                  onClick={() => {
                    cancel();
                    setOpenId(null);
                    setIsMenuOpen((isOpen) => !isOpen);
                  }}
                >
                  <Icon of={MenuIcon} size={18} />
                </Button>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {isMenuOpen ? (
              <motion.nav
                key="site-mobile-nav"
                id="site-mobile-nav"
                aria-label={say('ui.siteNav.mobileNavigation')}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="flex max-h-[calc(100dvh-5rem)] flex-col gap-1 overflow-y-auto px-5 pb-4 md:hidden"
              >
                <NavLink
                  target={HOME}
                  here={here}
                  InSiteLink={InSiteLink}
                  onClick={close}
                  className="rounded-xl p-3 text-base font-semibold text-text no-underline hover-hover:hover:bg-[var(--surface-hover)] focus-visible:focus-ring"
                >
                  {say('common.home')}
                </NavLink>
                {NAV_GROUPS.map((section) => (
                  <section
                    key={section.id}
                    aria-label={say(section.label)}
                    className="mt-2 border-t border-border/60 pt-3"
                  >
                    <p className="px-3 pb-1 text-sm font-semibold text-text-muted">
                      {say(section.label)}
                    </p>
                    <div className="flex flex-col gap-1">
                      {section.items.map((item) => (
                        <NavEntry
                          key={item.label}
                          item={item}
                          here={here}
                          InSiteLink={InSiteLink}
                          size="menu"
                          onChoose={close}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                <div className="mt-2 grid gap-1 border-t border-border/60 pt-3">
                  {SOCIAL_LINKS.map((social) => (
                    <Button
                      key={social.href}
                      variant="ghost"
                      size="lg"
                      className="justify-start gap-3 text-text"
                      onClick={() => {
                        close();
                        window.open(social.href, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      <BrandGlyph of={social.mark} size={18} />
                      {say(social.label)}
                    </Button>
                  ))}
                </div>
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
                className="absolute start-5 top-full hidden w-[min(64rem,calc(100%-2.5rem))] origin-top-left pt-2 md:block"
              >
                <motion.div
                  initial={false}
                  animate={{ height: height ?? 'auto' }}
                  transition={isStill ? { duration: 0 } : { duration: 0.3, ease: EASE_OUT }}
                  className="grid overflow-hidden rounded-[1.25rem] border border-border bg-surface-raised shadow-[var(--shadow-lifted)]"
                >
                  <AnimatePresence initial={false} custom={direction}>
                    <motion.section
                      key={group.id}
                      ref={measureRef}
                      aria-label={say(group.label)}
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
                        <HoverHighlight rect={rect} radius="md" />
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
                              size="panel"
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
                          'relative isolate flex min-h-[13rem] flex-col justify-end gap-2 overflow-hidden rounded-[0.875rem] p-5',
                          INKED_GROUPS.has(group.id)
                            ? '[--color-text:var(--home-ink)]'
                            : '[--color-text:var(--color-on-scrim)]',
                        )}
                      >
                        <DitherGradient
                          isShown
                          isFrozen
                          stops={NAV_HUES[group.id]}
                          className="absolute inset-0 -z-10"
                        />
                        <p className="text-sm font-semibold text-text/80">{say(group.eyebrow)}</p>
                        <p className="text-pretty text-lg font-medium leading-snug tracking-[-0.01em] text-text">
                          {say(group.blurb)}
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

SiteNav.displayName = 'SiteNav';

export { SiteNav };
