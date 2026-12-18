/** A colour typed in any common way, such as "f60", "#FF6600" or "ff6600", as "#ff6600", or null when it isn't one. */
const parseHex = (text: string): string | null => {
  const raw = text.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(raw)) return `#${[...raw].map((c) => c + c).join('')}`;
  if (/^[0-9a-f]{6}$/.test(raw)) return `#${raw}`;
  return null;
};

export { parseHex };
