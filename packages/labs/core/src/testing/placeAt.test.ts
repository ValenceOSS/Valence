import { describe, expect, it } from 'vitest';
import { placeAt } from './placeAt';

describe('placeAt', () => {
  it('gives an element a box on the page', () => {
    const el = document.createElement('div');
    placeAt(el, 10, 20, 30, 40);
    expect(el.getBoundingClientRect()).toMatchObject({ left: 10, top: 20, width: 30, height: 40 });
  });
});
