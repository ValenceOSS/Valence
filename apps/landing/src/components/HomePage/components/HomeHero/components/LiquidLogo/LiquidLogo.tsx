import { useEffect, useRef } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { useSiteTheme } from '@ValenceUI/SiteNav/useSiteTheme';
import { cn } from '@ValenceUI/cn';
import { startLiquidLogo } from './startLiquidLogo';
import type { LiquidLogoLook, LiquidLogoProps } from './LiquidLogo.types';

const DEFAULT_MARK = '/valence-logo.svg';

/**
 * The Valence mark sculpted in Three.js as a slowly rotating liquid-glass object that refracts and
 * reflects the hero's studio light. Holds still for whoever asked for reduced motion, and draws
 * nothing when WebGL is unavailable or software rendering is marked on the document root.
 *
 * @param src - URL of the SVG logo to extrude into 3D glass layers.
 * @param className - Extra classes for sizing and positioning the canvas wrapper.
 */
const LiquidLogo = ({ src = DEFAULT_MARK, className }: LiquidLogoProps) => {
  const isStill = useReducedMotionConfig() === true;
  const theme = useSiteTheme();
  const holder = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const wake = useRef<(() => void) | null>(null);
  const look = useRef<LiquidLogoLook>({ src, theme, isStill });

  useEffect(() => {
    look.current = { src, theme, isStill };
    wake.current?.();
  }, [src, theme, isStill]);

  useEffect(() => {
    const container = holder.current;
    const canvas = surface.current;
    const isDrawnInSoftware = document.documentElement.dataset.graphics === 'software';

    if (container === null || canvas === null || isDrawnInSoftware) {
      return undefined;
    }

    const running = startLiquidLogo(container, canvas, () => look.current);

    wake.current = running?.wake ?? null;

    return () => {
      wake.current = null;
      running?.stop();
    };
  }, []);

  return (
    <div ref={holder} aria-hidden className={cn('relative overflow-hidden', className)}>
      <canvas ref={surface} className="block h-full w-full" />
    </div>
  );
};

LiquidLogo.displayName = 'LiquidLogo';

export { LiquidLogo };
