import { describe, expect, it } from 'vitest';
import { dropdownCardStyles } from './dropdownCardStyles';

describe('dropdownCardStyles', () => {
  it('sinks a group into a card darker than the menu with a fine rule between its items', () => {
    expect(dropdownCardStyles()).toContain('var(--color-surface)_30%');
    expect(dropdownCardStyles()).toContain('[&>.dd-item+.dd-item]:before:bg-line');
  });
});
