import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpacedTime } from './SpacedTime';

describe('SpacedTime', () => {
  it('reads as the time it was given, with each colon set apart', () => {
    const { container } = render(<SpacedTime time="3:43:52" />);
    expect(container).toHaveTextContent('3:43:52');
    expect(container.querySelectorAll('.mx-\\[0\\.12em\\]')).toHaveLength(2);
  });

  it('shows a time with no colon as it is', () => {
    const { container } = render(<SpacedTime time="52" className="text-muted" />);
    expect(container).toHaveTextContent('52');
    expect(container.firstElementChild).toHaveClass('tabular-nums', 'text-muted');
    expect(container.querySelectorAll('.mx-\\[0\\.12em\\]')).toHaveLength(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SpacedTime.displayName).toBe('SpacedTime');
  });
});
