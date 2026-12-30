import { describe, expect, it } from 'vitest';
import { pageCovers } from './pageCovers';

describe('pageCovers', () => {
  it('starts with nothing over the page and nobody listening', () => {
    expect(pageCovers.count).toBe(0);
    expect(pageCovers.listeners.size).toBe(0);
  });
});
