import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GuideChannelCell } from './GuideChannelCell';

describe('GuideChannelCell', () => {
  it('shows the channel’s number and name, and is pressed to watch it', () => {
    const onPress = vi.fn();

    render(
      <GuideChannelCell
        channel={{ id: 'one', number: 1, name: 'Harbour One' }}
        isPlaying={false}
        label="Watch Harbour One"
        onPress={onPress}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Watch Harbour One' }));

    expect(onPress).toHaveBeenCalled();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('shows a logo in place of the name, and marks playing and unavailable channels', () => {
    const { container } = render(
      <GuideChannelCell
        channel={{ id: 'two', name: 'Northlight', logo: '/n.png', isUnavailable: true }}
        isPlaying
        label="Watch Northlight"
        onPress={vi.fn()}
        actions={<span>Keep</span>}
      />,
    );

    expect(container.querySelector('img[src="/n.png"]')).not.toBeNull();
    expect(screen.queryByText('Northlight')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-playing', '');
    expect(container.firstElementChild).toHaveAttribute('data-unavailable', '');
    expect(screen.getByText('Keep')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(GuideChannelCell.displayName).toBe('GuideChannelCell');
  });
});
