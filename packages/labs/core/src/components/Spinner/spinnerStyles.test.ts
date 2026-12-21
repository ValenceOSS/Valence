import { describe, expect, it } from 'vitest';
import { spinnerStyles } from './spinnerStyles';

describe('spinnerStyles', () => {
  it('sizes the ring and colours it by how things ended', () => {
    expect(spinnerStyles({ size: 'lg', status: 'running' })).toContain('[--size:32px]');
    expect(spinnerStyles({ size: 'md', status: 'failed' })).toContain('text-error-ink');
  });
});
