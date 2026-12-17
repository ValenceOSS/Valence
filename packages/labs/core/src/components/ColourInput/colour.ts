type Hsv = { h: number; s: number; v: number };

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** A colour typed in any common way, such as "f60", "#FF6600" or "ff6600", as "#ff6600", or null when it isn't one. */
const parseHex = (text: string): string | null => {
  const raw = text.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(raw)) return `#${[...raw].map((c) => c + c).join('')}`;
  if (/^[0-9a-f]{6}$/.test(raw)) return `#${raw}`;
  return null;
};

/** A "#rrggbb" colour as hue (0–360), saturation and brightness (0–1). */
const toHsv = (hex: string): Hsv => {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h =
    d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max };
};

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

export { clamp, parseHex, toHex, toHsv };
export type { Hsv };
