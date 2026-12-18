import { describe, expect, it } from 'vitest';
import { checkBoxStyles } from './checkBoxStyles';

describe('checkBoxStyles', () => {
  it('rounds the box fully for a round mark', () => {
    expect(checkBoxStyles({ shape: 'round', described: false })).toContain('rounded-[50%]');
  });

  it('drops the box onto the first line of a described label', () => {
    expect(checkBoxStyles({ shape: 'box', described: true })).toContain('mt-[calc(');
  });
});
