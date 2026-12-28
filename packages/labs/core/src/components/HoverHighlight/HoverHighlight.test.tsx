import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HoverHighlight } from './HoverHighlight';

const SOMEWHERE = { left: 8, top: 4, width: 120, height: 36 };

describe('HoverHighlight', () => {
  it('stays unseen while no pointer rests on anything', () => {
    const { container } = render(<HoverHighlight rect={null} />);
    expect(container.querySelector('span')).not.toHaveAttribute('data-on');
  });

  it('sits over the row it was given', () => {
    const { container } = render(<HoverHighlight rect={SOMEWHERE} />);
    const fill = container.querySelector('span');
    expect(fill).toHaveAttribute('data-on');
    expect(fill).toHaveStyle({ width: '120px', height: '36px', transform: 'translate(8px, 4px)' });
  });

  it('fades where it was when the pointer leaves', () => {
    const { container, rerender } = render(<HoverHighlight rect={SOMEWHERE} />);
    rerender(<HoverHighlight rect={null} />);
    const fill = container.querySelector('span');
    expect(fill).not.toHaveAttribute('data-on');
    expect(fill).toHaveStyle({ transform: 'translate(8px, 4px)' });
  });

  it('is decoration a screen reader skips and the pointer passes through', () => {
    const { container } = render(<HoverHighlight rect={SOMEWHERE} />);
    expect(container.querySelector('span')).toHaveAttribute('aria-hidden');
    expect(container.querySelector('span')).toHaveClass('pointer-events-none', 'bg-wash');
  });

  it('rounds itself like whatever it slides over', () => {
    const { container } = render(<HoverHighlight rect={SOMEWHERE} shape="pill" />);
    expect(container.querySelector('span')).toHaveClass('rounded-full');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HoverHighlight.displayName).toBe('HoverHighlight');
  });
});
