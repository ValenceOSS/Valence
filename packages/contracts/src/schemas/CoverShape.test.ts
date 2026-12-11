import { describe, expect, it } from 'vitest';
import { CoverShapeSchema } from './CoverShape';

describe('CoverShapeSchema', () => {
  it('takes a square cover or a book’s tall one', () => {
    expect(CoverShapeSchema.safeParse('square').success).toBe(true);
    expect(CoverShapeSchema.safeParse('book').success).toBe(true);
  });

  it('refuses any other shape', () => {
    expect(CoverShapeSchema.safeParse('round').success).toBe(false);
  });
});
