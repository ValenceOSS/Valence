import { cn } from '@ValenceUI/cn';
import type { DotFieldProps } from './DotField.types';

/**
 * A field of fine dots in the page's own ink, strongest in the top right corner and fading out away
 * from it, coming in once asked to show, and there already for whoever asked for stillness.
 *
 * @param isShown - Whether it has come in.
 * @param className - Where the caller places it.
 */
const DotField = ({ isShown, className }: DotFieldProps) => (
  <div
    aria-hidden
    className={cn(
      'pointer-events-none bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-text)_9%,transparent)_0.8px,transparent_1.3px)] bg-[length:6px_6px] [mask-image:radial-gradient(ellipse_at_top_right,#000,transparent_70%)] motion-safe:transition-opacity motion-safe:delay-[450ms] motion-safe:duration-[900ms] motion-safe:ease-out',
      isShown ? 'opacity-100' : 'opacity-0 motion-reduce:opacity-100',
      className,
    )}
  />
);

DotField.displayName = 'DotField';

export { DotField };
