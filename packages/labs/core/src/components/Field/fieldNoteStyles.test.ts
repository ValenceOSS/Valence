import { describe, expect, it } from 'vitest';
import { fieldNoteStyles } from './fieldNoteStyles';

describe('fieldNoteStyles', () => {
  it('tucks the note up under its label', () => {
    expect(fieldNoteStyles()).toContain('-mt-0.5');
  });
});
