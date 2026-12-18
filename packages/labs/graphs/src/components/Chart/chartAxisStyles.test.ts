import { describe, expect, it } from 'vitest';
import { chartAxisStyles } from './chartAxisStyles';

describe('chartAxisStyles', () => {
  it('sets a trend chart’s labels a size up', () => {
    expect(chartAxisStyles({ size: 'trend' })).toContain('[&_text]:text-[12px]');
  });
});
