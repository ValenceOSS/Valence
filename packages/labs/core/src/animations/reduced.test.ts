import { afterEach, describe, expect, it, vi } from 'vitest';
import { reduceMotion } from '@ValenceLabs/core/testing/reduceMotion';
import { reduced } from './reduced';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('reduced', () => {
  it('follows the reader asking for less motion', () => {
    reduceMotion();
    expect(reduced()).toBe(true);
  });

  it('is off otherwise', () => {
    reduceMotion(false);
    expect(reduced()).toBe(false);
  });
});
