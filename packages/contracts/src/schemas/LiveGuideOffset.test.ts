import { describe, expect, it } from 'vitest';
import { LiveGuideOffsetChangeSchema } from './LiveGuideOffset';

describe('LiveGuideOffset', () => {
  it('reads a correction of a whole number of minutes, for a scope', () => {
    expect(LiveGuideOffsetChangeSchema.parse({ scope: 'source', minutes: -120 })).toEqual({
      scope: 'source',
      minutes: -120,
    });
  });

  it('refuses a correction of more than a day', () => {
    expect(LiveGuideOffsetChangeSchema.safeParse({ scope: 'channel', minutes: 1500 }).success).toBe(
      false,
    );
  });
});
