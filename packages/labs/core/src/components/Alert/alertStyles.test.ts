import { describe, expect, it } from 'vitest';
import { alertStyles } from './alertStyles';

describe('alertStyles', () => {
  it('tints a warning with its own colour', () => {
    expect(alertStyles({ tone: 'warning', detailed: false })).toContain(
      '[--tone:var(--color-warning)]',
    );
  });

  it('keeps a quiet alert on the plain raised surface', () => {
    expect(alertStyles({ tone: 'quiet', detailed: false })).toContain('bg-raised');
  });

  it('lines the icon up with the title when there is more to read', () => {
    expect(alertStyles({ tone: 'quiet', detailed: true })).toContain('items-start');
  });
});
