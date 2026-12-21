import { describe, expect, it } from 'vitest';
import { entriesOf } from './entriesOf';

const group = (id: string, count: number) => ({
  id,
  title: id,
  month: 'June',
  year: '2024',
  photos: Array.from({ length: count }, (_, n) => ({
    id: `${id}-${n}`,
    src: '/a.webp',
    width: 300,
    height: 200,
    alt: 'a',
  })),
});

describe('entriesOf', () => {
  it('puts a heading before each group of rows', () => {
    const entries = entriesOf([group('sat', 6), group('sun', 2)], 600, 200, 4);
    expect(entries[0]!.kind).toBe('head');
    expect(entries.filter((e) => e.kind === 'head')).toHaveLength(2);
    expect(entries.filter((e) => e.kind === 'row').length).toBeGreaterThan(2);
  });
});
