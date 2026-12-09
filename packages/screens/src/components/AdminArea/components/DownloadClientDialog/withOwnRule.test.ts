import { describe, expect, it } from 'vitest';
import { withOwnRule } from './withOwnRule';

describe('withOwnRule', () => {
  it('sets one rule, keeping the rest the client said', () => {
    expect(withOwnRule({ slowHours: 3 }, 'stalledHours', 24)).toEqual({
      slowHours: 3,
      stalledHours: 24,
    });
  });

  it('keeps never as the client’s own', () => {
    expect(withOwnRule({}, 'slowHours', null)).toEqual({ slowHours: null });
  });

  it('hands a rule back to the default', () => {
    expect(withOwnRule({ slowHours: 3, stalledHours: 24 }, 'slowHours', undefined)).toEqual({
      stalledHours: 24,
    });
  });
});
