import { describe, expect, it } from 'vitest';
import { BAR_LOOKS, QUIET_BAR } from './BAR_LOOKS';

describe('BAR_LOOKS', () => {
  it('tints a bar in the colour of where it stands', () => {
    expect(BAR_LOOKS.success?.bar).toContain('bg-success');
    expect(BAR_LOOKS.info?.out).toBe('bg-info');
  });

  it('keeps the quiet look for a tone with no colour of its own', () => {
    expect(BAR_LOOKS.quiet).toBe(QUIET_BAR);
    expect(BAR_LOOKS.contrast).toBeUndefined();
  });
});
