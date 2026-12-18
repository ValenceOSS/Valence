import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { useSlidingMark } from './useSlidingMark';

const Group = ({ pressed }: { pressed: string | null }) => {
  const root = useRef<HTMLDivElement>(null);
  const mark = useSlidingMark(root, pressed ?? '');
  return (
    <div ref={root}>
      <span ref={mark} data-testid="mark" />
      {['day', 'week'].map((id) => (
        <span key={id} data-pressed={id === pressed ? '' : undefined}>
          {id}
        </span>
      ))}
    </div>
  );
};
Group.displayName = 'Group';

describe('useSlidingMark', () => {
  it('shows the mark under the pressed segment', () => {
    render(<Group pressed="week" />);
    expect(screen.getByTestId('mark').style.opacity).toBe('1');
  });

  it('hides the mark when nothing is pressed', () => {
    render(<Group pressed={null} />);
    expect(screen.getByTestId('mark').style.opacity).toBe('0');
  });
});
