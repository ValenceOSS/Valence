import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GuideChannelCell } from './GuideChannelCell';

describe('GuideChannelCell', () => {
  it('writes a channel without a logo by name, and is pressed to watch it', () => {
    const onPress = vi.fn();

    render(
      <GuideChannelCell
        channel={{ id: 'one', name: 'Harbour One' }}
        isPlaying={false}
        label="Watch Harbour One"
        onPress={onPress}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Watch Harbour One' }));

    expect(onPress).toHaveBeenCalled();
    expect(screen.getByText('Harbour One')).toBeInTheDocument();
  });

  it('draws a channel with a logo as the logo, and marks playing and unavailable channels', () => {
    const { container } = render(
      <GuideChannelCell
        channel={{ id: 'two', name: 'Northlight', logo: '/n.png', isUnavailable: true }}
        isPlaying
        label="Watch Northlight"
        onPress={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('img[src="/n.png"]').length).toBe(1);
    expect(screen.queryByText('Northlight')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-playing', '');
    expect(container.firstElementChild).toHaveAttribute('data-unavailable', '');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(GuideChannelCell.displayName).toBe('GuideChannelCell');
  });

  it('writes the name where the logo will not load', () => {
    const { container } = render(
      <GuideChannelCell
        channel={{ id: 'three', name: 'Kestrel', logo: '/k.png' }}
        isPlaying={false}
        label="Watch Kestrel"
        onPress={vi.fn()}
      />,
    );

    fireEvent.error(container.querySelector('img') ?? document.body);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Kestrel')).toBeInTheDocument();
  });

  it('reads a logo once it loads, leaving one that cannot be read without a plate', () => {
    const { container } = render(
      <GuideChannelCell
        channel={{ id: 'four', name: 'Atlas', logo: '/a.png' }}
        isPlaying={false}
        label="Watch Atlas"
        onPress={vi.fn()}
      />,
    );

    fireEvent.load(container.querySelector('img') ?? document.body);

    expect(container.querySelector('[data-tone]')).toBeNull();
  });
});
