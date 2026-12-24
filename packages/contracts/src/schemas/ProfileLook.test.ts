import { describe, expect, it } from 'vitest';
import { PLAIN_LOOK, ProfileLookSchema } from './ProfileLook';

describe('how a profile looks beyond its picture', () => {
  it('is plain when nothing was chosen', () => {
    expect(ProfileLookSchema.parse({})).toEqual(PLAIN_LOOK);
  });

  it('keeps a border, a name style and a theme, colours in lower case', () => {
    const look = ProfileLookSchema.parse({
      border: { kind: 'gradient', colour: '#FF0000', to: '#00ff00' },
      nameStyle: { font: 'manrope', colour: '#ffffff', to: null, effect: 'glow' },
      theme: { from: '#3a0f14', to: '#e86a85' },
    });

    expect(look.border?.colour).toBe('#ff0000');
    expect(look.nameStyle?.effect).toBe('glow');
    expect(look.theme?.to).toBe('#e86a85');
  });

  it('forgets a part it cannot read rather than the whole look', () => {
    const look = ProfileLookSchema.parse({
      border: { kind: 'sparkles', colour: '#ffffff', to: '#ffffff' },
      theme: { from: '#000000', to: '#ffffff' },
    });

    expect(look.border).toBeNull();
    expect(look.theme).toEqual({ from: '#000000', to: '#ffffff' });
  });
});
