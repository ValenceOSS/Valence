import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GuideChannelCell } from './GuideChannelCell';

describe('GuideChannelCell', () => {
  it('writes a channel without a logo by name, with its number, and is pressed to watch it', () => {
    const onPress = vi.fn();

    render(
      <GuideChannelCell
        channel={{ id: 'one', number: 1, name: 'Harbour One' }}
        isPlaying={false}
        label="Watch Harbour One"
        numberLabel="1"
        onPress={onPress}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Watch Harbour One' }));

    expect(onPress).toHaveBeenCalled();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('Harbour One')).toBeInTheDocument();
  });

  it('draws a channel with a logo as the logo, and marks playing and unavailable channels', () => {
    const { container } = render(
      <GuideChannelCell
        channel={{ id: 'two', name: 'Northlight', logo: '/n.png', isUnavailable: true }}
        isPlaying
        label="Watch Northlight"
        numberLabel=""
        onPress={vi.fn()}
        actions={<span>Keep</span>}
      />,
    );

    expect(container.querySelectorAll('img[src="/n.png"]').length).toBe(1);
    expect(container.firstElementChild).toHaveAttribute('data-logo', '');
    expect(screen.queryByText('Northlight')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-playing', '');
    expect(container.firstElementChild).toHaveAttribute('data-unavailable', '');
    expect(screen.getByText('Keep')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(GuideChannelCell.displayName).toBe('GuideChannelCell');
  });
});
