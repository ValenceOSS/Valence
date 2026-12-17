import { clamp } from './clamp';
import type { Hsv } from './ColourInput.types';

/** Hue, saturation and brightness as a "#rrggbb" colour. */
const toHex = ({ h, s, v }: Hsv): string => {
  const f = (k: number) => {
    const x = (k + h / 60) % 6;
    return v - v * s * clamp(Math.min(x, 4 - x));
  };
  return `#${[f(5), f(3), f(1)]
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

export { toHex };
