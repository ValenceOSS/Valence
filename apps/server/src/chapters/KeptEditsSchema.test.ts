import { describe, expect, it } from 'vitest';
import { KeptEditsSchema } from './KeptEditsSchema';

describe('KeptEditsSchema', () => {
  it('reads anything it does not know as nothing chosen', () => {
    expect(KeptEditsSchema.parse(null)).toEqual({ use: 'automatic', edited: null });
  });
});
