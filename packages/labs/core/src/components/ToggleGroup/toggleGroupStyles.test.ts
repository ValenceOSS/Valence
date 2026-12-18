import { describe, expect, it } from 'vitest';
import { toggleGroupStyles } from './toggleGroupStyles';

describe('toggleGroupStyles', () => {
  it('keeps the hook other rules reach for', () => {
    expect(toggleGroupStyles().split(' ')).toContain('v-toggle-group');
  });
});
