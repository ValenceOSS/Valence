import { describe, expect, it } from 'vitest';
import { FACE_SIZES } from './FACE_SIZES';

describe('FACE_SIZES', () => {
  it('fans a group wider than it gathers one, and lifts it higher than a face alone', () => {
    expect(FACE_SIZES.fannedStep).toBeGreaterThan(FACE_SIZES.overlapStep);
    expect(FACE_SIZES.fannedLift).toBeGreaterThan(FACE_SIZES.lift);
  });
});
