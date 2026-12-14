import { useRef } from 'react';
import { useReducedMotionConfig, useScroll, useTransform } from 'motion/react';
import { DotField } from '@ValenceLanding/components/HomePage/components/DotField/DotField';
import { PHONES } from '@ValenceLanding/components/HomePage/components/PhoneFan/PHONES';
import { FannedPhone } from '@ValenceLanding/components/HomePage/components/PhoneFan/components/FannedPhone/FannedPhone';

const CARD = 'rounded-2xl border border-border bg-[var(--home-card)]';

/**
 * The phone app, cut down to two cards on the same columns as the hero: a line about it on the
 * narrower, and on the wider five small phones fanned out over a field of fine dots, running off the
 * card's foot. They open out from a stack as the card scrolls into view; whoever asked for
 * stillness sees them open.
 */
const HomePhones = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const isStill = useReducedMotionConfig() === true;
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'center center'],
  });
  const opened = useTransform(scrollYProgress, [0.1, 0.9], isStill ? [1, 1] : [0, 1]);

  return (
    <section
      aria-label="Valence on a phone"
      className="grid gap-3 bg-[var(--home-back)] px-3 pb-3 lg:grid-cols-3"
    >
      <div className={`${CARD} flex flex-col justify-end gap-3 p-7 sm:p-8`}>
        <h2 className="text-balance text-2xl font-semibold tracking-[-0.02em] text-text">
          In your pocket, on your server.
        </h2>
        <p className="max-w-sm text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
          The phone app plays your music, films and books from your own server, at home or away, and
          keeps them for the train.
        </p>
      </div>

      <div
        ref={stageRef}
        className={`${CARD} relative isolate h-[24rem] overflow-hidden sm:h-[28rem] lg:col-span-2`}
      >
        <DotField isShown className="absolute inset-0 -z-10 opacity-50" />
        <div className="absolute inset-x-0 top-16 flex justify-center">
          {PHONES.map((phone) => (
            <FannedPhone key={phone.label} phone={phone} opened={opened} isSmall />
          ))}
        </div>
      </div>
    </section>
  );
};

HomePhones.displayName = 'HomePhones';

export { HomePhones };
