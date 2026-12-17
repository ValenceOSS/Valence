const probe = () => {
  const el = document.createElement('span');
  el.style.display = 'none';
  document.body.appendChild(el);
  return el;
};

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

const lum = (hex: string) => {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

export { contrast, resolveHex };
