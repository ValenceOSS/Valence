import { describe, expect, it } from 'vitest';
import { labApi } from './labApi';

describe('labApi', () => {
  it('reads each family from its source', () => {
    const api = labApi();
    const badge = api['Badge']?.find((part) => part.name === 'Badge');
    expect(badge?.props.some((prop) => prop.name === 'tone')).toBe(true);
  });

  it('carries the Base UI parts a component is built on', () => {
    const checkbox = labApi()['Checkbox']?.find((part) => part.name === 'Checkbox');
    expect(checkbox?.base.length).toBeGreaterThan(0);
  });
});
