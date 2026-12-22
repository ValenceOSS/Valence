import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GuideProgrammeBlock } from './GuideProgrammeBlock';

const PROGRAMME = { id: 'a', channelId: 'one', title: 'Gotham Nights', startsAt: 0, endsAt: 1000 };

describe('GuideProgrammeBlock', () => {
  it('shows its line above the title, and is pressed to watch', () => {
    const onPress = vi.fn();

    render(
      <GuideProgrammeBlock
        programme={PROGRAMME}
        left={10}
        width={200}
        now={2000}
        isPlaying={false}
        meta="19:30 – 20:30"
        label="Gotham Nights"
        onPress={onPress}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Gotham Nights, 19:30 – 20:30' }));

    expect(onPress).toHaveBeenCalled();
    expect(screen.getByText('19:30 – 20:30')).toBeInTheDocument();
  });

  it('shows how far through it is while it is on', () => {
    const { container } = render(
      <GuideProgrammeBlock
        programme={PROGRAMME}
        left={0}
        width={200}
        now={250}
        isPlaying
        meta="1 min left"
        label="Gotham Nights"
        onPress={vi.fn()}
      />,
    );

    expect(container.querySelector('[role=progressbar]')).toHaveAttribute('aria-valuenow', '25');
  });

  it('leaves out the line above when there is nothing to say', () => {
    render(
      <GuideProgrammeBlock
        programme={null}
        left={0}
        width={200}
        now={0}
        isPlaying={false}
        meta=""
        label="Live · no guide"
        onPress={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Live · no guide' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(GuideProgrammeBlock.displayName).toBe('GuideProgrammeBlock');
  });
});
