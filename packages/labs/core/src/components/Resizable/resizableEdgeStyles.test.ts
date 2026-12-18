import { describe, expect, it } from 'vitest';
import { resizableEdgeStyles } from './resizableEdgeStyles';

describe('resizableEdgeStyles', () => {
  it('straddles the panel edge it drags from', () => {
    expect(resizableEdgeStyles({ edge: 'end', folded: false })).toContain('-end-2');
    expect(resizableEdgeStyles({ edge: 'start', folded: false })).toContain('-start-2');
  });

  it('tucks inside the panel once it is folded away', () => {
    expect(resizableEdgeStyles({ edge: 'end', folded: true })).toContain('end-0');
  });
});
