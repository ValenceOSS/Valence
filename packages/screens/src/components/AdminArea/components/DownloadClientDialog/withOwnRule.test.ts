import { describe, expect, it } from 'vitest';
import { withOwnRule } from './withOwnRule';

describe('withOwnRule', () => {
  it('sets one rule, keeping the rest the client said', () => {
    expect(withOwnRule({ slowDays: 3 }, 'stalledHours', 24)).toEqual({
      slowDays: 3,
      stalledHours: 24,
    });
  });

  it('keeps never as the client’s own', () => {
    expect(withOwnRule({}, 'slowDays', null)).toEqual({ slowDays: null });
  });

  it('hands a rule back to the default', () => {
    expect(withOwnRule({ slowDays: 3, stalledHours: 24 }, 'slowDays', undefined)).toEqual({
      stalledHours: 24,
    });
  });
});
