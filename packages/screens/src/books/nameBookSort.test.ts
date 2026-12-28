import { describe, expect, it } from 'vitest';
import { nameBookSort } from './nameBookSort';

describe('nameBookSort', () => {
  it('names every order', () => {
    expect(nameBookSort('title')).toBe('Title');
    expect(nameBookSort('added')).toBe('Recently added');
    expect(nameBookSort('author')).not.toBe('');
    expect(nameBookSort('newest')).not.toBe('');
  });
});
