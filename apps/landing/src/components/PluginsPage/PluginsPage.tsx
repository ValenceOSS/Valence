import { useRef } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { ListTodo, ShieldLock, Signature } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { groupVariants, revealItemVariants } from '@ValenceUI/animations/reveal';
import { useReached } from '@ValenceUI/useReached';
import { LandingPageHero } from '@ValenceLanding/components/LandingPageHero/LandingPageHero';
import { PageBody } from '@ValenceLanding/components/PageBody/PageBody';
import { FeatureVisual } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/FeatureVisual';
import { PluginCard } from '@ValenceLanding/components/PluginsPage/components/PluginCard/PluginCard';
import { PromiseCard } from '@ValenceLanding/components/PluginsPage/components/PromiseCard/PromiseCard';
import { DOCS_URL } from '@ValenceLanding/content/DOCS_URL';
import { readCatalogue } from '@ValenceLanding/content/plugins/readCatalogue';
import type { PluginsPageProps } from './PluginsPage.types';
import rawCatalogue from 'virtual:plugin-catalogue';

const OFFICIAL = readCatalogue(rawCatalogue);

const PROMISES = [
  {
    title: 'Runs on your server',
    text: 'Sandboxed on the server. Never in your browser, phone or TV.',
    glyph: ShieldLock,
  },
  {
    title: 'Asks first',
    text: 'You see everything it wants to reach before it is installed.',
    glyph: ListTodo,
  },
  {
    title: 'Signed',
    text: 'Official plugins are signed and checked. Anything else is flagged.',
    glyph: Signature,
  },
] as const;

const SECTION_TITLE =
  'text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl';

/**
 * The official plugins, as the signed catalogue lists them: an opening card with a short word on
 * what plugins are and a way to start writing one, then a grey band with the three promises that
 * keep one safe, and a dark band with a card for each plugin saying what it does and, in a few
 * words, what it may reach.
 *
 * @param plugins - The plugins to list, the official catalogue unless a test says otherwise.
 */
const PluginsPage = ({ plugins = OFFICIAL }: PluginsPageProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const promisesRef = useRef<HTMLUListElement>(null);
  const arePromisesReached = useReached(promisesRef, { margin: '-60px' });

  return (
    <>
      <LandingPageHero
        eyebrow="Plugins"
        lead="Add to Valence without handing over"
        accent="the keys"
        description="Plugins run in a sandbox on your server and reach only what you allowed when you installed them."
        actions={
          <>
            <Button
              variant="confirm"
              size="lg"
              onClick={() => {
                window.location.assign(`${DOCS_URL}/plugins/getting-started`);
              }}
            >
              Write your own
            </Button>
            <Button
              variant="overlay"
              size="lg"
              onClick={() => {
                window.location.assign(`${DOCS_URL}/use/plugins`);
              }}
            >
              Read the plugin docs
            </Button>
          </>
        }
        aside={
          <div className="valence-glass valence-glass--film relative h-80 overflow-hidden rounded-[1.6rem] p-2 sm:h-96">
            <div className="h-full overflow-hidden rounded-[1.2rem] bg-surface">
              <FeatureVisual kind="plugins" />
            </div>
          </div>
        }
      />

      <section
        aria-labelledby="plugin-promises"
        className="flex flex-col gap-8 bg-[var(--home-features)] p-6 sm:p-8"
      >
        <div className="flex flex-col gap-2">
          <h2 id="plugin-promises" className={SECTION_TITLE}>
            What keeps a plugin safe
          </h2>
          <p className="text-[0.9375rem] text-text-muted">
            Three promises every plugin is held to before it reaches your library.
          </p>
        </div>

        <motion.ul
          ref={promisesRef}
          initial="hidden"
          animate={arePromisesReached ? 'shown' : 'hidden'}
          variants={groupVariants}
          className="grid gap-8 sm:grid-cols-3 sm:gap-6"
        >
          {PROMISES.map((promise, index) => (
            <motion.li
              key={promise.title}
              custom={index}
              variants={revealItemVariants(prefersReducedMotion)}
              className="list-none"
            >
              <PromiseCard title={promise.title} text={promise.text} glyph={promise.glyph} />
            </motion.li>
          ))}
        </motion.ul>
      </section>

      <PageBody>
        <section aria-labelledby="official-plugins" className="flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 id="official-plugins" className={SECTION_TITLE}>
              Official plugins
            </h2>
            <p className="text-[0.9375rem] text-text-muted">
              {plugins.length === 0
                ? 'Signed and checked by the Valence team.'
                : `${plugins.length.toString()} signed and checked by the Valence team. Install any of them from Admin › Plugins.`}
            </p>
          </div>

          {plugins.length === 0 ? (
            <p className="max-w-2xl text-[0.9375rem] text-text-muted">
              The official catalogue could not be read just now. The documentation shows how to
              write a plugin of your own in the meantime.
            </p>
          ) : (
            <ul aria-label="Official plugins" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {plugins.map((plugin, index) => (
                <PluginCard key={plugin.id} plugin={plugin} index={index} />
              ))}
            </ul>
          )}
        </section>
      </PageBody>
    </>
  );
};

PluginsPage.displayName = 'PluginsPage';

export { PluginsPage };
