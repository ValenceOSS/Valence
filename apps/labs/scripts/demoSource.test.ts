import { describe, expect, it } from 'vitest';
import { demoSource } from './demoSource';

describe('demoSource', () => {
  it('runs before the page is compiled', () => {
    const plugin = demoSource();
    expect(plugin.name).toBe('lab-demo-source');
    expect(plugin.enforce).toBe('pre');
  });
});
