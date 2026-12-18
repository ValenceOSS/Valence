import { describe, expect, it } from 'vitest';
import { sideToggleStyles } from './sideToggleStyles';

describe('sideToggleStyles', () => {
  it('keeps the hook other rules reach for', () => {
    expect(sideToggleStyles().split(' ')).toContain('v-side-toggle');
  });
});
