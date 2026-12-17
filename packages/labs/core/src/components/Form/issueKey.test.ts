import { describe, expect, it } from 'vitest';
import { issueKey } from './issueKey';

describe('issueKey', () => {
  it('names the field from the first step of the path', () => {
    expect(issueKey({ message: 'Too short', path: ['password', 0] })).toBe('password');
    expect(issueKey({ message: 'Taken', path: [{ key: 'email' }] })).toBe('email');
  });

  it('belongs to no field without a path', () => {
    expect(issueKey({ message: 'Nope' })).toBe('');
  });
});
