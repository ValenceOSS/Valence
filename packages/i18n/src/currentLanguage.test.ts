import { afterEach, describe, expect, it } from 'vitest';
import { currentLanguage } from './currentLanguage';
import { switchLanguage } from './switchLanguage';

afterEach(() => {
  switchLanguage('en');
});

describe('currentLanguage', () => {
  it('names the language being spoken', () => {
    expect(currentLanguage()).toBe('en');

    switchLanguage('de', {});

    expect(currentLanguage()).toBe('de');
  });
});
