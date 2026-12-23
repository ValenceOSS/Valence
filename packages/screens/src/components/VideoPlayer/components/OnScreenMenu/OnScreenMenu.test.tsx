import { useState } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPersonOnScreen } from '@ValenceClient/testing/aPersonOnScreen';
import { describe, expect, it, vi } from 'vitest';
import { aSongOnScreen } from '@ValenceClient/testing/aSongOnScreen';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { OnScreenMenu } from './OnScreenMenu';

vi.mock('@ValenceClient/music/useMyPlaylists', () => ({
  useMyPlaylists: () => ({ mine: [], changed: vi.fn() }),
}));

const PERSON = aPersonOnScreen(7, { name: 'Mara Quill', role: 'The Keeper' });

describe('OnScreenMenu', () => {
  it('lists the song and the people in the scene, and holds the bar while it is open', async () => {
    const onOpenPerson = vi.fn();
    const onOpenChange = vi.fn();

    renderInAnAddress(
      <OnScreenMenu
        now={{ people: [PERSON], song: aSongOnScreen() }}
        onOpenPerson={onOpenPerson}
        onOpenAlbum={vi.fn()}
        onOpenChange={onOpenChange}
      />,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Who’s on screen' }));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByText('First Light')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /The Keeper/ }));
    expect(onOpenPerson).toHaveBeenCalledWith(7);
  });

  it('says so where nobody is recognised', async () => {
    renderInAnAddress(
      <OnScreenMenu
        now={{ people: [], song: null }}
        onOpenPerson={vi.fn()}
        onOpenAlbum={vi.fn()}
      />,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Who’s on screen' }));

    expect(screen.getByText('Nobody recognised in this scene')).toBeInTheDocument();
  });

  it('keeps who was there as it opened, and lets the bar go when it is taken away', async () => {
    const onOpenChange = vi.fn();
    const Playing = () => {
      const [stage, setStage] = useState(0);

      return (
        <>
          <button
            type="button"
            onClick={() => {
              setStage(stage + 1);
            }}
          >
            On
          </button>
          {stage === 2 ? null : (
            <OnScreenMenu
              now={{ people: stage === 0 ? [PERSON] : [], song: null }}
              onOpenPerson={vi.fn()}
              onOpenAlbum={vi.fn()}
              onOpenChange={onOpenChange}
            />
          )}
        </>
      );
    };

    renderInAnAddress(<Playing />);
    await userEvent.click(await screen.findByRole('button', { name: 'Who’s on screen' }));

    const on = screen.getByText('On');

    fireEvent.click(on);
    expect(screen.getByText('Mara Quill')).toBeInTheDocument();

    fireEvent.click(on);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});
