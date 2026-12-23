import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '@ValenceUI/cn';
import { DotField } from '@ValenceUI/DotField';
import { useSiteTheme } from '@ValenceUI/SiteNav/useSiteTheme';
import { glowOfLights } from '@ValenceCore/functions/glowOfLights';
import { useUnderTheWindowBar } from '@ValenceScreens/desktop/useUnderTheWindowBar';
import type { WayInBackgroundProps } from './WayInBackground.types';

const VALENCE_BLUE = 'var(--color-accent)';

/**
 * The ground behind the way in, lit as a profile is: the household's own picture where it has set
 * one, dimmed, under a glow falling from the top corner in the colour of whoever is chosen or
 * pointed at — the most vivid colour in their picture, or Valence's blue — with a softer one across
 * from it, a field of fine dots fading out as it goes down, and all of it giving way to the page.
 * The glow passes from one person's colour to the next rather than jumping, the picture drifts as
 * slowly as an opening shot, and the lower corner the way in is set in falls dark enough to read on.
 *
 * Kept as its own component because more than one screen stands on it. Signing in and setting a
 * household up are one continuous moment to the person going through them, and the second looking
 * like a bare form after the first is what makes it read as two different pieces of software.
 *
 * It fades in on the first frame rather than appearing with the page, which is what stops a
 * background image arriving as a flash behind text somebody is already reading.
 *
 * @param splashscreen - The picture an operator set behind the way in, where there is one.
 * @param lights - The lights of the picture to glow in the colour of.
 */
const WayInBackground = ({ splashscreen = null, lights = [] }: WayInBackgroundProps) => {
  const [hasGround, setHasGround] = useState(false);
  const isLight = useSiteTheme() === 'light';
  const isStill = useReducedMotionConfig() === true;
  const glow =
    glowOfLights(
      lights.map((light) => ({
        colour: light.color,
        ...(light.weight === undefined ? {} : { weight: light.weight }),
      })),
    ) ?? VALENCE_BLUE;
  const strong = isLight ? '55%' : '90%';
  const soft = isLight ? '25%' : '45%';
  const ground: CSSProperties & Record<'--way-in-glow', string> = {
    '--way-in-glow': glow,
    backgroundImage: [
      `radial-gradient(circle at 82% 0%, color-mix(in oklab, var(--way-in-glow) ${strong}, transparent) 0%, color-mix(in oklab, var(--way-in-glow) ${soft}, transparent) 32%, transparent 70%)`,
      `radial-gradient(circle at 8% 30%, color-mix(in oklab, var(--way-in-glow) ${isLight ? '12%' : '22%'}, transparent) 0%, transparent 55%)`,
    ].join(', '),
  };

  useUnderTheWindowBar();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setHasGround(true);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-surface',
        'transition-opacity duration-[1200ms] ease-out motion-reduce:transition-none',
        hasGround ? 'opacity-100' : 'opacity-0',
      )}
    >
      {splashscreen === null ? null : (
        <>
          <motion.img
            src={splashscreen}
            alt=""
            initial={{ scale: 1.08, x: '-1.5%' }}
            {...(isStill
              ? {}
              : {
                  animate: { scale: 1.16, x: '1.5%' },
                  transition: {
                    duration: 48,
                    ease: 'easeInOut',
                    repeat: Infinity,
                    repeatType: 'mirror',
                  },
                })}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-surface/40" />
        </>
      )}

      <div
        className={cn(
          'absolute inset-0 transition-[--way-in-glow] duration-700 ease-out motion-reduce:transition-none',
          splashscreen === null ? '' : 'opacity-60',
        )}
        style={ground}
      />

      {splashscreen !== null ? null : (
        <DotField
          className={cn('inset-x-0 top-0 h-[70%]', isLight ? 'opacity-[0.12]' : 'opacity-20')}
        />
      )}

      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_40%,color-mix(in_oklab,var(--color-surface)_75%,transparent)_100%)]" />

      <div className="absolute inset-0 bg-[radial-gradient(130%_85%_at_0%_100%,var(--color-surface)_0%,color-mix(in_oklab,var(--color-surface)_55%,transparent)_45%,transparent_80%)] rtl:bg-[radial-gradient(130%_85%_at_100%_100%,var(--color-surface)_0%,color-mix(in_oklab,var(--color-surface)_55%,transparent)_45%,transparent_80%)]" />
    </div>
  );
};

WayInBackground.displayName = 'WayInBackground';

export { WayInBackground };
