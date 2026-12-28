import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MissingSongList } from './MissingSongList';

const SONGS = [
  {
    key: 'joga',
    song: { title: 'Jóga', artist: 'Björk', album: 'Homogenic', releaseId: null },
    coverUrl: null,
    albumKey: 'homogenic',
  },
  {
    key: 'army',
    song: { title: 'Army of Me', artist: 'Björk', album: null, releaseId: null },
    coverUrl: null,
    albumKey: 'army of me',
  },
];

describe('MissingSongList', () => {
  it('lists each song with its artist and album, switched on unless left out', () => {
    render(
      <MissingSongList
        songs={SONGS}
        leftOut={new Set(['army'])}
        isAsking={false}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByText('Björk · Homogenic')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Request Jóga' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Request Army of Me' })).not.toBeChecked();
  });

  it('says which song was switched, and holds them all still while asking', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <MissingSongList songs={SONGS} leftOut={new Set()} isAsking={false} onToggle={onToggle} />,
    );

    await userEvent.click(screen.getByRole('switch', { name: 'Request Jóga' }));

    expect(onToggle).toHaveBeenCalledWith('joga');

    rerender(<MissingSongList songs={SONGS} leftOut={new Set()} isAsking onToggle={onToggle} />);

    expect(screen.getByRole('switch', { name: 'Request Jóga' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});
