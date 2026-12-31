import { useEffect, useRef } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { ChevronLeft as ChevronLeftIcon } from '@keyline-icons/react';
import { BubbleWord } from '@ValenceLabs/core/components/BubbleWord/BubbleWord';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { revealTransition } from '@ValenceLabs/core/animations/revealTransition';
import { revealVariants } from '@ValenceLabs/core/animations/revealVariants';
import { staggerVariants } from '@ValenceLabs/core/animations/staggerVariants';
import { t } from '@ValenceI18n/t';
import type { SetupStepFrameProps } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame.types';

/**
 * One step of first-run setup, set as the way in sets its titles: the way back small above, the
 * step's heading large with its letters bubbling in one after another, what it is for, what it asks, and its ways
 * on, each arriving just after the one above it. The heading takes focus as the step arrives, so
 * somebody moving through setup with a screen reader hears where they have landed.
 *
 * @param title - What the step is.
 * @param lead - What it is for, in a sentence or two, where the title alone does not say.
 * @param children - What it asks.
 * @param onBack - Told to go back a step, where there is one to go back to.
 * @param isBackDisabled - Whether going back is held, as it is while something is being made.
 * @param actions - Its ways on.
 */
const SetupStepFrame = ({
  title,
  lead,
  children,
  onBack,
  isBackDisabled = false,
  actions,
}: SetupStepFrameProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const heading = useRef<HTMLHeadingElement>(null);
  const part = {
    variants: revealVariants(prefersReducedMotion),
    transition: revealTransition(prefersReducedMotion),
  };

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <motion.section
      variants={staggerVariants}
      initial="hidden"
      animate="shown"
      className="flex w-full flex-col gap-8"
    >
      <header className="flex flex-col items-start gap-4">
        <motion.h1
          ref={heading}
          tabIndex={-1}
          className="text-4xl font-semibold text-balance text-text outline-none sm:text-5xl"
        >
          <span className="sr-only">{title}</span>
          {title.split(' ').map((word, at, words) => (
            <span key={`${word}-${at.toString()}`} aria-hidden>
              {at === 0 ? null : ' '}
              <BubbleWord word={word} from={words.slice(0, at).join('').length} isShown />
            </span>
          ))}
        </motion.h1>

        {lead === undefined ? null : (
          <motion.div {...part} className="text-md text-muted">
            {lead}
          </motion.div>
        )}
      </header>

      {children === undefined ? null : (
        <motion.div {...part} className="flex flex-col gap-7">
          {children}
        </motion.div>
      )}

      {actions === undefined && onBack === undefined ? null : (
        <motion.footer {...part} className="flex flex-wrap items-center justify-end gap-3">
          {onBack === undefined ? null : (
            <Button icon={ChevronLeftIcon} morph={false} disabled={isBackDisabled} onClick={onBack}>
              {t('common.back')}
            </Button>
          )}
          {actions}
        </motion.footer>
      )}
    </motion.section>
  );
};

SetupStepFrame.displayName = 'SetupStepFrame';

export { SetupStepFrame };
