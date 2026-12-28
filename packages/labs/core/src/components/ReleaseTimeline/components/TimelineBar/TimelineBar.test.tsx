import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TimelineBar } from './TimelineBar';

const DOTS = [
  { id: 'e3', left: 22, isOut: true },
  { id: 'e4', left: 330, isOut: false },
];

describe('TimelineBar', () => {
  it('opens the show when pressed', async () => {
    const onPress = vi.fn();
    render(
      <TimelineBar
        tone="info"
        left={10}
        width={352}
        dots={DOTS}
        isOver={false}
        label="Severance"
        onPress={onPress}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Severance' }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('fills the dots of what is out and leaves the rest hollow', () => {
    const { container } = render(
      <TimelineBar
        tone="success"
        left={0}
        width={352}
        dots={DOTS}
        isOver={false}
        label="Severance"
        onPress={() => {}}
      />,
    );
    expect(container.querySelectorAll('[data-out]')).toHaveLength(1);
  });

  it('marks a run that is over so it can be dimmed, whatever its tone', () => {
    const { container } = render(
      <TimelineBar
        tone="contrast"
        left={0}
        width={44}
        dots={[]}
        isOver
        label="Arrival"
        onPress={() => {}}
      />,
    );
    expect(container.querySelector('[data-over]')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TimelineBar.displayName).toBe('TimelineBar');
  });
});
