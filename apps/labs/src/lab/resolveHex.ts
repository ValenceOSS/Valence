const probe = () => {
  const el = document.createElement('span');
  el.style.display = 'none';
  document.body.appendChild(el);
  return el;
};

/** The hex a colour token resolves to on this page, in the scheme given, or the browser's own colour where it is not rgb. */
const resolveHex = (token: string, scheme?: 'light' | 'dark') => {
  const el = probe();
  if (scheme) el.style.colorScheme = scheme;
  el.style.color = `var(--color-${token})`;
  const rgb = getComputedStyle(el).color;
  el.remove();
  const m = rgb.match(/[\d.]+/g);
  if (!m || !rgb.startsWith('rgb')) return rgb;
  const [r, g, b] = m.map(Number);
  return `#${[r, g, b].map((v) => Math.round(v!).toString(16).padStart(2, '0')).join('')}`;
};

export { resolveHex };
