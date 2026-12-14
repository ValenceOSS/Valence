import { cn } from '@ValenceUI/cn';
import { webpSourcesOf } from '@ValenceLanding/webpSourcesOf';
import type { DesktopShotProps } from './DesktopShot.types';

const SRC = '/desktop/home.png';

/**
 * The Mac app's home page, its window drawn with clear glass round the page and a faint light
 * edge, and the page behind the window blurred where that glass is, so whatever it sits on shows
 * through frosted. It rises into place when asked to show, the blur and the picture fading in apart
 * so the blur still reaches the page behind while they fade, and whoever asked for stillness sees
 * it there already.
 *
 * @param isShown - Whether it has risen into place.
 * @param className - Where the caller places it.
 */
const EASE =
  'motion-safe:delay-[500ms] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]';

const DesktopShot = ({ isShown, className }: DesktopShotProps) => {
  const fade = cn(
    'motion-safe:transition-opacity',
    EASE,
    isShown ? 'opacity-100' : 'opacity-0 motion-reduce:opacity-100',
  );

  return (
    <div
      className={cn(
        'relative aspect-[2560/1600] motion-safe:transition-[translate]',
        EASE,
        isShown ? 'translate-y-0' : 'translate-y-4 motion-reduce:translate-y-0',
        className,
      )}
    >
      <div
        aria-hidden
        className={cn(
          'absolute inset-0 rounded-[1.1%/1.75%] backdrop-blur-2xl backdrop-saturate-150',
          fade,
        )}
      />
      <img
        src={SRC}
        srcSet={webpSourcesOf(SRC, [800, 1600, 2560])}
        sizes="(min-width: 1024px) 58vw, 92vw"
        width={2560}
        height={1600}
        alt="The Valence app on a Mac, open on its home page"
        draggable={false}
        className={cn(
          'relative block size-full select-none drop-shadow-[0_24px_48px_rgb(0_0_0/0.45)]',
          fade,
        )}
      />
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 rounded-[1.1%/1.75%] border border-white/6',
          fade,
        )}
      />
    </div>
  );
};

DesktopShot.displayName = 'DesktopShot';

export { DesktopShot };
