import { describe, expect, it } from 'vitest';
import { sayVerbatim } from '@ValenceI18n/sayVerbatim';
import { saying } from '@ValenceI18n/saying';
import { isGoneFromTheLibrary } from './isGoneFromTheLibrary';

describe('isGoneFromTheLibrary', () => {
  it('tells what left the library from what could not be fetched', () => {
    const problem = saying('common.noLongerInTheLibrary');

    expect(isGoneFromTheLibrary({ state: 'failed', problem })).toBe(true);
    expect(isGoneFromTheLibrary({ state: 'failed', problem: sayVerbatim('No seeders') })).toBe(
      false,
    );
    expect(isGoneFromTheLibrary({ state: 'failed', problem: null })).toBe(false);
    expect(isGoneFromTheLibrary({ state: 'wanted', problem })).toBe(false);
  });
});
