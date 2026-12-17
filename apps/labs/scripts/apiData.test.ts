import { describe, expect, it } from 'vitest';
import { apiData } from './apiData';

describe('apiData', () => {
  it('is the plugin that serves the lab API', () => {
    expect(apiData().name).toBe('lab-api-data');
  });
});
