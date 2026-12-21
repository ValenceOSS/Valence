import { describe, expect, it } from 'vitest';
import { linkStyles } from './linkStyles';

describe('linkStyles', () => {
  it('underlines a text link and sweeps a fuller line in on hover', () => {
    const text = linkStyles({ look: 'text', current: false });
    expect(text).toContain('underline');
    expect(text).toContain('data-text:after:content-[attr(data-text)]');
  });

  it('leaves a bare link to whatever wraps it', () => {
    expect(linkStyles({ look: 'bare', current: false })).not.toContain('underline');
  });

  it('marks the page you are on in full text colour', () => {
    expect(linkStyles({ look: 'muted', current: true })).toContain('[--faint:var(--line)]');
  });
});
