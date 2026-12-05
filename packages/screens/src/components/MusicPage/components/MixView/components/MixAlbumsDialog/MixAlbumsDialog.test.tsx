import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MixAlbumsDialog } from './MixAlbumsDialog';

const SONG = { title: 'Plug In Baby', artist: 'Muse', album: 'Origin', releaseId: null };

describe('MixAlbumsDialog', () => {
  it('lists the albums a mix wants, and asks for the one chosen', async () => {
    const onChoose = vi.fn();

    render(
      <MixAlbumsDialog
        isOpen
        albums={[
          {
            key: 'a',
            album: 'Origin',
            artist: 'Muse',
            coverUrl: 'https://example.test/a.jpg',
            song: SONG,
          },
          {
            key: 'b',
            album: 'Absolution',
            artist: 'Muse',
            coverUrl: null,
            song: { ...SONG, album: 'Absolution' },
          },
        ]}
        onClose={vi.fn()}
        onChoose={onChoose}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Request an album' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Origin/ }));

    expect(onChoose).toHaveBeenCalledWith(SONG);
  });

  it('closes', async () => {
    const onClose = vi.fn();

    render(<MixAlbumsDialog isOpen albums={[]} onClose={onClose} onChoose={vi.fn()} />);

    for (const close of screen.getAllByRole('button', { name: 'Close' })) {
      await userEvent.click(close);
    }

    expect(onClose).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MixAlbumsDialog.displayName).toBe('MixAlbumsDialog');
  });
});
