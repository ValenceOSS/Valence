import type { BrandMarkName } from '@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types';

const BRAND_OPTICS: Readonly<
  Partial<Record<BrandMarkName, { side: number; middle: number; scale?: number }>>
> = {
  android: { side: 0, middle: 0.572 },
  apple: { side: 0.093, middle: 0.587 },
  brave: { side: 0.074, middle: 0.464 },
  docker: { side: 0, middle: 0.555 },
  firefox: { side: 0.016, middle: 0.564 },
  github: { side: 0, middle: 0.463 },
  linux: { side: 0.088, middle: 0.528 },
  transmission: { side: 0, middle: 0.5, scale: 0.89 },
  valence: { side: 0.075, middle: 0.522, scale: 0.85 },
  typescript: { side: 0, middle: 0.468, scale: 0.65 },
  rust: { side: 0, middle: 0.496, scale: 0.81 },
  vite: { side: 0, middle: 0.387, scale: 0.85 },
  hono: { side: 0, middle: 0.587 },
  betterauth: { side: 0, middle: 0.498, scale: 0.8 },
  postgres: { side: 0, middle: 0.433 },
  radix: { side: 0, middle: 0.401 },
  ffmpeg: { side: 0, middle: 0.49, scale: 0.71 },
  vitest: { side: 0, middle: 0.467, scale: 0.85 },
};

export { BRAND_OPTICS };
