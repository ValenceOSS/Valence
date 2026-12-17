import { describe, expect, it } from 'vitest';
import { iconByName } from './iconByName';
import { loadIcons } from './loadIcons';

describe('loadIcons', () => {
  it('puts the hand-picked groups first and every other icon after', async () => {
    const groups = await loadIcons();
    expect(groups.at(-1)?.name).toBe('All icons');
    expect(groups.at(-1)?.icons.length).toBeGreaterThan(100);
  });

  it('names icons in words', async () => {
    const groups = await loadIcons();
    const [name] = groups.at(-1)?.icons[0] ?? [];
    expect(name).toMatch(/^[a-z0-9 ]+$/u);
    expect(iconByName.has(name ?? '')).toBe(true);
  });

  it('loads only once', () => {
    expect(loadIcons()).toBe(loadIcons());
  });
});
