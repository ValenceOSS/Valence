import { useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotionConfig } from 'motion/react';
import {
  BookOpen as BookOpenIcon,
  Download as DownloadIcon,
  Smartphone as SmartphoneIcon,
} from '@keyline-icons/react';
import { revealTransition, revealVariants, staggerVariants } from '@ValenceUI/animations/reveal';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { TooltipScope } from '@ValenceUI/TooltipScope';
import { CyclingWord } from '@ValenceLanding/components/HomePage/components/HomeHero/components/CyclingWord/CyclingWord';
import { ReleasePill } from '@ValenceLanding/components/HomePage/components/ReleasePill/ReleasePill';
import { HOME_HEADLINE } from '@ValenceLanding/components/HomePage/HOME_HEADLINE';
import { DOCS_URL } from '@ValenceLanding/content/DOCS_URL';
import { HOME_KINDS } from '@ValenceLanding/components/HomePage/HOME_KINDS';
import type { HomeIntroProps } from './HomeIntro.types';

const KIND_STAYS_MS = 2200;

const PLATFORMS = [
  { name: 'macOS', mark: 'apple' },
  { name: 'Windows', mark: 'windows' },
  { name: 'Linux', mark: 'linux' },
  { name: 'iPhone & iPad', icon: SmartphoneIcon },
  { name: 'Android', mark: 'android' },
] as const;

/**
 * What Valence is, for the narrow card beside the app: the newest release in its top corner, and at
 * its foot the app's icon, one line naming what it holds, a sentence under it, a way to download it
 * and its docs, and the mark of every platform it runs on, each named on hover and leading to the
 * downloads. It rises in once asked to show, and whoever asked for stillness sees it there already.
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
      className="@container flex h-full flex-col justify-between gap-12 p-7 sm:p-10"
    >
      <motion.div variants={rise} transition={settle}>
        <ReleasePill />
      </motion.div>

      <div>
        <motion.img
          variants={rise}
          transition={settle}
          src="/brand/valence-app-icon-light.png"
          width={512}
          height={512}
          alt=""
          draggable={false}
          className="mb-6 size-14 select-none"
        />
        <motion.h1
          variants={rise}
          transition={settle}
          className="whitespace-nowrap font-sans text-[clamp(1.75rem,8.2cqi,3.75rem)] font-semibold leading-[1.06] tracking-[-0.015em] text-text"
        >
          <span className="sr-only">{HOME_HEADLINE}</span>
          <span aria-hidden>
            Your <CyclingWord words={HOME_KINDS} staysMs={KIND_STAYS_MS} isStill={isStill} />
            <br />
            on your own server.
          </span>
        </motion.h1>

        <motion.p
          variants={rise}
          transition={settle}
          className="mt-5 max-w-[30rem] text-pretty text-base leading-relaxed text-text/75 sm:text-lg"
        >
          Films, shows, music, books and live TV, streamed from a server you own.
        </motion.p>

        <motion.div variants={rise} transition={settle} className="mt-8 flex flex-wrap gap-3">
          <Button
            variant="confirm"
            size="xl"
            onClick={() => {
              void navigate({ to: '/downloads' });
            }}
          >
            <Icon of={DownloadIcon} size={18} />
            Download
          </Button>
          <Button
            variant="secondary"
            size="xl"
            onClick={() => {
              window.location.assign(DOCS_URL);
            }}
          >
            <Icon of={BookOpenIcon} size={18} />
            Docs
          </Button>
        </motion.div>

        <motion.ul
          variants={rise}
          transition={settle}
          aria-label="Runs on"
          className="mt-5 -ms-2 flex items-center gap-1"
        >
          <TooltipScope>
            {PLATFORMS.map((platform) => (
              <li key={platform.name}>
                <Button
                  variant="bare"
                  size="none"
                  isIconOnly
                  label={platform.name}
                  onClick={() => {
                    void navigate({ to: '/downloads' });
                  }}
                  className="grid size-9 place-items-center rounded-lg text-text-muted transition-[color,background-color,translate,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:bg-[var(--surface-hover)] hover:text-text active:scale-95 motion-reduce:hover:translate-y-0"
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
      </div>
    </motion.section>
  );
};

HomeIntro.displayName = 'HomeIntro';

export { HomeIntro };
