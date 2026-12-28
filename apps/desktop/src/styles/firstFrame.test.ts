import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(resolve(import.meta.dirname, '../../index.html'), 'utf8');

const stylesheet = readFileSync(
  resolve(import.meta.dirname, '../../../../packages/ui/src/styles/valence.css'),
  'utf8',
);

/**
 * Reads what a custom property is set to within one rule of the stylesheet.
 *
 * @param selector - The rule's selector.
 * @param property - The custom property.
 * @returns Its value, or nothing where the rule does not set it.
 */
const valueIn = (selector: string, property: string): string | undefined => {
  const rule = stylesheet.split(`\n${selector} {`)[1]?.split('\n}')[0];

  return rule?.split(`${property}: `)[1]?.split(';')[0];
};

describe('the first frame', () => {
  it('places a Mac’s page where the stylesheet will, so it does not move once that loads', () => {
    const bar = valueIn(":root[data-valence-platform='darwin']", '--valence-window-bar-height');
    const scroller = ":root[data-valence-scroller='body']";
    const frame = valueIn(scroller, '--valence-page-frame');
    const round = valueIn(scroller, '--valence-page-round');

    expect([bar, frame, round]).not.toContain(undefined);
    expect(page).toContain(`inset: ${String(bar)} ${String(frame)} ${String(frame)};`);
    expect(page).toContain(`border-radius: ${String(round)};`);
  });

  it('is painted in the stylesheet’s own light and dark grounds', () => {
    const [light, ...dark] = [...stylesheet.matchAll(/--color-surface: (#[0-9a-f]{6});/gu)].map(
      (found) => found[1],
    );

    expect(new Set(dark).size).toBe(1);
    expect(page).toContain(`light-dark(${String(light)}, ${String(dark[0])})`);
  });
});
