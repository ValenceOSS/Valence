import { describe, expect, it } from 'vitest';
import { photoGridCheckStyles } from './photoGridCheckStyles';

describe('photoGridCheckStyles', () => {
  it('shows the day tick on hover and while selecting', () => {
    expect(photoGridCheckStyles()).toContain('group-hover/head:opacity-100');
    expect(photoGridCheckStyles()).toContain('group-data-selecting/head:opacity-100');
  });
});
