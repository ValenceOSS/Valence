import { describe, expect, it } from 'vitest';
import { listWordsStyles } from './listWordsStyles';

describe('listWordsStyles', () => {
  it('lets the words take the room the control leaves', () => {
    expect(listWordsStyles()).toContain('flex-[1_1_0]');
  });
});
