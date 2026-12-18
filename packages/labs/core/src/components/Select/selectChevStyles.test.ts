import { describe, expect, it } from 'vitest';
import { selectChevStyles } from './selectChevStyles';

describe('selectChevStyles', () => {
  it('hides the chevron when the choice cannot change', () => {
    expect(selectChevStyles()).toContain('[.v-select[data-readonly]_&]:hidden');
  });
});
