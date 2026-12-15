import { useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotionConfig } from 'motion/react';
import { Smartphone as SmartphoneIcon } from '@keyline-icons/react';
import { revealTransition, revealVariants, staggerVariants } from '@ValenceUI/animations/reveal';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { TooltipScope } from '@ValenceUI/TooltipScope';
import { DOCS_URL } from '@ValenceLanding/content/DOCS_URL';
import { DocsGlyph } from '@ValenceUI/DocsGlyph';
import { DownloadGlyph } from '@ValenceUI/DownloadGlyph';
import type { HomeIntroProps } from './HomeIntro.types';

const PLATFORMS = [
  { name: 'macOS', mark: 'apple' },
  { name: 'Windows', mark: 'windows' },
  { name: 'Linux', mark: 'linux' },
  { name: 'iPhone & iPad', icon: SmartphoneIcon },
  { name: 'Android', mark: 'android' },
] as const;

/**
 * What Valence is, centred at the top of the home page's card and set light over its blues in either
 * theme: one large line, a sentence under it, a way to download it and to its docs, and the mark of
 * every platform it runs on, each named on hover and leading to the downloads. It rises in once asked to show,
 * and whoever asked for stillness sees it there already.
 *
 * @param isShown - Whether it has risen in.
 */
const HomeIntro = ({ isShown }: HomeIntroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const rise = revealVariants(prefersReducedMotion);
  const settle = revealTransition(prefersReducedMotion, 'heavy');
  const navigate = useNavigate();

  return (
    <motion.section
      aria-label="Valence"
      variants={staggerVariants}
      initial={isStill ? false : 'hidden'}
      animate={isShown ? 'shown' : 'hidden'}
      className="flex flex-col items-center px-6 text-center [--color-text:var(--color-on-scrim)]"
    >
      <motion.h1
        variants={rise}
        transition={settle}
        className="max-w-[16ch] text-balance font-sans text-[clamp(2.25rem,5vw,4.75rem)] font-semibold leading-[0.88] tracking-[-0.03em] text-text"
      >
        Stream everything you own.
      </motion.h1>

      <motion.p
        variants={rise}
        transition={settle}
        className="mt-5 max-w-[34rem] text-balance text-base leading-tight text-text/80 sm:text-lg"
      >
        Films, shows, music, audiobooks and live TV from your own server, on every screen in the
        house. Free and open source.
      </motion.p>

      <motion.div
        variants={rise}
        transition={settle}
        className="mt-8 flex flex-wrap justify-center gap-3"
      >
        <Button
          variant="confirm"
          size="lg"
          className="group"
          onClick={() => {
            void navigate({ to: '/downloads' });
          }}
        >
          <DownloadGlyph />
          Download
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="group"
          onClick={() => {
            window.location.assign(DOCS_URL);
          }}
        >
          <DocsGlyph />
          Docs
        </Button>
      </motion.div>

      <motion.ul
        variants={rise}
        transition={settle}
        aria-label="Runs on"
        className="mt-5 flex items-center justify-center gap-1 [--color-text-muted:color-mix(in_oklab,var(--color-on-scrim)_70%,transparent)]"
      >
        <TooltipScope>
          {PLATFORMS.map((platform) => (
            <li key={platform.name}>
              <Button
                variant="subtle"
                size="lg"
                isIconOnly
                label={platform.name}
                onClick={() => {
                  void navigate({ to: '/downloads' });
                }}
              >
                {'mark' in platform ? (
                  <BrandGlyph of={platform.mark} size={20} />
                ) : (
                  <Icon of={platform.icon} size={20} />
                )}
              </Button>
            </li>
          ))}
        </TooltipScope>
      </motion.ul>
    </motion.section>
  );
};

HomeIntro.displayName = 'HomeIntro';

export { HomeIntro };
