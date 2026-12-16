import { cn } from '@ValenceUI/cn';
import type { FaceRingProps } from './FaceRing.types';

/**
 * A face in a ring of glass, a translucent band with a fine bright edge, as a profile's face is
 * shown large, and as the phone rings it.
 *
 * @param children - The face.
 * @param className - Its size, and anything else of the caller's own layout.
 */
const FaceRing = ({ children, className }: FaceRingProps) => (
  <span
    className={cn(
      'flex rounded-full bg-on-scrim/15 p-1.5 ring-1 ring-on-scrim/30 ring-inset',
      className,
    )}
  >
    {children}
  </span>
);

FaceRing.displayName = 'FaceRing';

export { FaceRing };
