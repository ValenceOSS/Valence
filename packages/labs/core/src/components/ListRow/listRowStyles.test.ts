import { describe, expect, it } from 'vitest';
import { listRowStyles } from './listRowStyles';

describe('listRowStyles', () => {
  it('wraps the control under the words in a narrow list', () => {
    expect(listRowStyles()).toContain('flex-wrap');
  });
});
