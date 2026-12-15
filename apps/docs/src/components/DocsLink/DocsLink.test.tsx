import { describe, expect, it } from 'vitest';
import { DocsLink } from '@ValenceDocs/components/DocsLink/DocsLink';

describe('DocsLink', () => {
  it('sets a display name so devtools can identify it', () => {
    expect(DocsLink.displayName).toBe('DocsLink');
  });
});
