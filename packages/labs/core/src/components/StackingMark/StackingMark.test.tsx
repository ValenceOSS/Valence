import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StackingMark } from './StackingMark';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('StackingMark', () => {
  it('draws the three layers of the mark, base first', () => {
    const { container } = render(<StackingMark />);
    const layers = [...(container.firstElementChild?.children ?? [])];

    expect(layers).toHaveLength(3);
  });

  it('keeps the mark’s own shape, so a height alone sizes it', () => {
    const { container } = render(<StackingMark className="h-4" />);

    expect(container.firstElementChild).toHaveStyle({ aspectRatio: String(140 / 132) });
    expect(container.firstElementChild).toHaveClass('h-4');
  });

  it('is a picture with a name where it is given one', () => {
    render(<StackingMark label="Valence" />);

    expect(screen.getByRole('img', { name: 'Valence' })).toBeInTheDocument();
  });

  it('is hidden from assistive technology where it has no name', () => {
    const { container } = render(<StackingMark />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('only moves for somebody who has not asked for less motion', () => {
    const { container } = render(<StackingMark />);
    const layers = [...(container.firstElementChild?.children ?? [])];

    layers.forEach((layer) => {
      expect(layer.className).toContain('motion-safe:animate-[v-stacking-drop');
    });
  });

  it('stacks, holds and lifts away again for a screen that waits', () => {
    const { container } = render(<StackingMark isLooping delay={0.5} />);
    const [base] = [...(container.firstElementChild?.children ?? [])];

    expect(base?.className).toContain('v-stacking-loop-base');
    expect(base).toHaveStyle({ '--after': '0.5s' });
  });

  it('keeps its looping animation once told to stop, so it settles rather than starting again', () => {
    const { container, rerender } = render(<StackingMark isLooping />);

    rerender(<StackingMark />);

    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      'v-stacking-loop-base',
    );
  });

  it('takes up the loop of the mark it carries on from, so it settles rather than jumping', () => {
    const { container } = render(<StackingMark wasLooping startedAt={0} />);

    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      'v-stacking-loop-base',
    );
  });

  it('stays still once it has come to rest, though less motion stops being asked for', () => {
    const query = Object.assign(new EventTarget(), { matches: true });

    vi.stubGlobal('matchMedia', () => query);

    const { container, rerender } = render(<StackingMark isLooping />);
    const base = container.firstElementChild?.firstElementChild;

    rerender(<StackingMark />);
    act(() => {
      query.matches = false;
      query.dispatchEvent(new Event('change'));
    });
    expect(base?.className).not.toContain('v-stacking');

    rerender(<StackingMark isLooping />);
    expect(base?.className).toContain('v-stacking-loop-base');
  });

  it('is simply there where it was seen stacking elsewhere', () => {
    const { container } = render(<StackingMark isStacked />);

    expect(container.firstElementChild?.firstElementChild?.className).not.toContain('v-stacking');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StackingMark.displayName).toBe('StackingMark');
  });
});
