import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotionConfig } from 'motion/react';
import { useRef } from 'react';
import { ArrowRight as ArrowRightIcon } from '@keyline-icons/react/fill';
import { groupVariants, revealItemVariants } from '@ValenceUI/animations/reveal';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { useReached } from '@ValenceUI/useReached';
import { DitherGradient } from '@ValenceUI/DitherGradient';
import { DITHER_STOPS } from '@ValenceUI/DitherGradient/DITHER_STOPS';
import { NAVIGATION } from '@ValenceDocs/content/NAVIGATION';
import type { NavSection } from '@ValenceDocs/content/DocPage.types';

const BLURBS: Readonly<Record<string, string>> = {
  start: 'What Valence is, what it needs to run, and a path from nothing to your first film.',
  install:
    'Docker Compose, the proxy in front, storage, hardware transcoding, updates and rollback.',
  use: 'Libraries, playback, accounts, requests, jobs and every setting in the admin area.',
  develop: 'Architecture, local setup, the coding standard, testing, plugins and releases.',
  plugins:
    'Write a plugin: the manifest, permissions, the host API, building blocks, themes and signing.',
  reference: 'Environment variables, ports, command line tools, the API and troubleshooting.',
};

const LISTED = 4;

const HERO_STOPS = DITHER_STOPS.toReversed();

type DocsHomeProps = {
  sections?: readonly NavSection[];
};

/**
 * The front page of the documentation: a dithered blue opening band like the main site's saying what is covered with a way into the quick start and the API, then every part of it in a full-width grid split by hairlines, each with what it covers and its first few pages.
 *
 * @param sections - The parts to offer, defaulting to every section of the site.
 */
const DocsHome = ({ sections = NAVIGATION }: DocsHomeProps) => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotionConfig();
  const gridRef = useRef<HTMLUListElement>(null);
  const isGridReached = useReached(gridRef, { margin: '-80px' });

  return (
    <>
      <section className="relative isolate overflow-hidden bg-surface-raised [--color-text:var(--color-on-scrim)]">
        <DitherGradient isShown isFromTop stops={HERO_STOPS} className="absolute inset-0 -z-10" />

        <div className="flex w-full flex-col items-center gap-5 px-6 pb-14 pt-[clamp(9.5rem,11vw,11rem)] text-center sm:px-8 sm:pb-20">
          <h1 className="max-w-[20ch] text-balance text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text">
            Run it, use it, and <span className="text-text/60">build on it</span>
          </h1>

          <p className="max-w-[38rem] text-pretty text-lg leading-relaxed text-text/75">
            Everything about running, using and building on Valence, the self-hosted streaming
            platform for the library you already own.
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-3">
            <Button
              variant="confirm"
              size="lg"
              onClick={() => {
                void navigate({ to: '/$', params: { _splat: 'start/quick-start' } });
              }}
            >
              Read the quick start
            </Button>
            <Button
              variant="overlay"
              size="lg"
              onClick={() => {
                void navigate({ to: '/api' });
              }}
            >
              Browse the API
            </Button>
          </div>
        </div>
      </section>

      <section
        aria-label="Every part of the documentation"
        className="flex w-full flex-col gap-8 p-6 sm:p-8"
      >
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl">
            Start wherever you are
          </h2>
          <p className="text-[0.9375rem] text-text-muted">
            Every part, from a first install to writing plugins.
          </p>
        </div>

        <motion.ul
          ref={gridRef}
          initial="hidden"
          animate={isGridReached ? 'shown' : 'hidden'}
          variants={groupVariants}
          className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3"
        >
          {sections.map((section, index) => {
            const [first] = section.items;

            return first === undefined ? null : (
              <motion.li
                key={section.id}
                custom={index}
                variants={revealItemVariants(prefersReducedMotion)}
                className="list-none border-t border-border/50"
              >
                <article className="flex h-full flex-col gap-3 py-6">
                  <h3 className="text-xl font-semibold tracking-[-0.02em] text-text">
                    <Link to={first.path} className="hover:text-[var(--color-docs-text-accent)]">
                      {section.title}
                    </Link>
                  </h3>
                  <p className="text-[0.9375rem] leading-relaxed text-text-muted">
                    {BLURBS[section.id] ?? ''}
                  </p>
                  <ul className="mt-auto flex flex-col gap-1.5 pt-2">
                    {section.items.slice(0, LISTED).map((item) => (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          className="group inline-flex items-center gap-1.5 text-sm text-text hover:text-[var(--color-docs-text-accent)]"
                        >
                          <span className="inline-flex text-text-muted transition-transform duration-[var(--duration-fast)] ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:text-accent">
                            <Icon of={ArrowRightIcon} size={13} />
                          </span>
                          {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <span className="text-xs text-text-muted">
                    {section.items.length.toString()} pages
                  </span>
                </article>
              </motion.li>
            );
          })}
        </motion.ul>
      </section>
    </>
  );
};

DocsHome.displayName = 'DocsHome';

export type { DocsHomeProps };

export { DocsHome };
