import { describe, expect, it } from 'vitest';
import { audnexusRegionOf } from './audnexusRegionOf';

describe('audnexusRegionOf', () => {
  it('files a store under its own region, and an unknown one under the American', () => {
    expect(audnexusRegionOf({ host: 'api.audible.co.uk', language: 'english' })).toBe('uk');
    expect(audnexusRegionOf({ host: 'api.audible.example', language: 'english' })).toBe('us');
  });
});
