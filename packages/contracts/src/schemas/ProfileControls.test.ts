import { describe, expect, it } from 'vitest';
import { ProfileControlsChangeSchema, ProfileControlsSchema } from './ProfileControls';

describe('ProfileControlsSchema', () => {
  it('reads every control a profile has', () => {
    const controls = {
      isKids: true,
      mayRequest: false,
      hidesExplicitMusic: true,
      mayJoinParties: false,
      mayChangeSettings: false,
    };

    expect(ProfileControlsSchema.parse(controls)).toEqual(controls);
  });
});

describe('ProfileControlsChangeSchema', () => {
  it('reads a change to some of the controls', () => {
    expect(ProfileControlsChangeSchema.parse({ isKids: true })).toEqual({ isKids: true });
  });

  it('refuses a change to nothing', () => {
    expect(ProfileControlsChangeSchema.safeParse({}).success).toBe(false);
  });
});
