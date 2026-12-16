import { act, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { rememberServerName } from '@ValenceClient/session/rememberServerName';
import { ConnectToServer } from './ConnectToServer';

vi.mock('@ValenceClient/session/readServerBrand', () => ({
  readServerBrand: () => Promise.resolve(null),
}));

/**
 * Draws the picker, and lets what it asks of each server it offers answer before handing it over.
 *
 * @param picker - The picker to draw.
 * @returns What was drawn.
 */
const drawn = async (picker: ReactElement) => {
  const view = render(picker);

  await act(async () => {});

  return view;
};

const shown = (reach: (address: string) => Promise<boolean>) => {
  const onConnected = vi.fn();
  const actor = userEvent.setup({ delay: null });

  render(<ConnectToServer onConnected={onConnected} reach={reach} />);

  return {
    actor,
    onConnected,
    field: () => screen.getByLabelText(/server address/i),
    connect: () => screen.getByRole('button', { name: /connect/i }),
  };
};

const answering = () => vi.fn(() => Promise.resolve(true));

describe('ConnectToServer', () => {
  it('keeps the address once something answered at it', async () => {
    const world = shown(answering());

    await world.actor.type(world.field(), 'valence.example.com');
    await world.actor.click(world.connect());

    await waitFor(() => {
      expect(world.onConnected).toHaveBeenCalledWith('https://valence.example.com');
    });
  });

  it('asks the address it worked out rather than what was typed', async () => {
    const reach = answering();
    const world = shown(reach);

    await world.actor.type(world.field(), '  valence.example.com/  ');
    await world.actor.click(world.connect());

    await waitFor(() => {
      expect(reach).toHaveBeenCalledWith('https://valence.example.com');
    });
  });

  it('keeps nothing where nothing answered, and says where it looked', async () => {
    const world = shown(vi.fn(() => Promise.resolve(false)));

    await world.actor.type(world.field(), 'valence.example.com');
    await world.actor.click(world.connect());

    expect(
      await screen.findByText(/Couldn’t connect to https:\/\/valence\.example\.com/i),
    ).toBeInTheDocument();
    expect(world.onConnected).not.toHaveBeenCalled();
  });

  it('says what is wrong with an address rather than asking the network about it', async () => {
    const reach = answering();
    const world = shown(reach);

    await world.actor.type(world.field(), 'not a server');
    await world.actor.click(world.connect());

    expect(await screen.findByText(/isn’t a valid web address/i)).toBeInTheDocument();
    expect(reach).not.toHaveBeenCalled();
  });

  it('asks for something rather than reaching for an empty address', async () => {
    const reach = answering();
    const world = shown(reach);

    await world.actor.click(world.connect());

    expect(await screen.findByText(/enter the address/i)).toBeInTheDocument();
    expect(reach).not.toHaveBeenCalled();
  });

  it('says it is looking, since a server that is not there takes a while to say so', async () => {
    let answer: (found: boolean) => void = () => undefined;
    const world = shown(
      () =>
        new Promise<boolean>((resolve) => {
          answer = resolve;
        }),
    );

    await world.actor.type(world.field(), 'valence.example.com');
    await world.actor.click(world.connect());

    expect(await screen.findByText(/Looking for it/i)).toBeInTheDocument();

    answer(true);

    await waitFor(() => {
      expect(world.onConnected).toHaveBeenCalled();
    });
  });
});

describe('coming back because the server stopped answering', () => {
  it('says which server, rather than showing an empty box and no reason', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        startWith="https://valence.example.com"
        couldNotReach="https://valence.example.com"
      />,
    );

    expect(
      screen.getByText(/Couldn’t reach Valence at https:\/\/valence\.example\.com/),
    ).toBeInTheDocument();
  });

  it('puts the address back in the box, since nobody remembers what they typed months ago', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        startWith="https://valence.example.com"
        couldNotReach="https://valence.example.com"
      />,
    );

    expect(screen.getByLabelText('Server address')).toHaveValue('https://valence.example.com');
  });

  it('says nothing of the sort on a first launch', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} />);

    expect(screen.getByLabelText('Server address')).toHaveValue('');
    expect(screen.queryByText(/Couldn’t reach/)).toBeNull();
  });
});

describe('the way in', () => {
  it('wears the mark, so the first screen is Valence rather than a form on a blank page', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} />);

    expect(screen.getByRole('img', { name: 'Valence' })).toBeInTheDocument();
  });

  it('asks its question as a heading, at the size the profile gate asks its own', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} />);

    expect(
      screen.getByRole('heading', { name: 'Which Valence server do you use?' }),
    ).toBeInTheDocument();
  });
});

describe('what it found on this machine', () => {
  it('offers a server it found, so nobody types the address of their own machine', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} found={['http://localhost:8420']} />);

    expect(screen.getByRole('button', { name: 'localhost:8420' })).toBeInTheDocument();
  });

  it('connects to it when pressed, without asking again what has already answered', async () => {
    const onConnected = vi.fn();

    await drawn(<ConnectToServer onConnected={onConnected} found={['http://localhost:8420']} />);

    await userEvent.click(screen.getByRole('button', { name: 'localhost:8420' }));

    expect(onConnected).toHaveBeenCalledWith('http://localhost:8420');
  });

  it('offers each of them where somebody runs more than one', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        found={['http://localhost:8420', 'http://127.0.0.1:9000']}
      />,
    );

    expect(screen.getByRole('button', { name: 'localhost:8420' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '127.0.0.1:9000' })).toBeInTheDocument();
  });

  it('offers nothing where nothing was found, rather than an empty heading', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} />);

    expect(screen.queryByText('Found on your network')).not.toBeInTheDocument();
  });

  it('still lets somebody give an address of their own, once they ask to', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} found={['http://localhost:8420']} />);

    expect(screen.queryByLabelText('Server address')).not.toBeInTheDocument();
    expect(screen.queryByText('The address you’d open in a browser.')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Another address' }));

    const field = await screen.findByLabelText('Server address');

    expect(field).toHaveFocus();
    expect(field).toHaveAccessibleDescription('The address you’d open in a browser.');
  });

  it('keeps the box open once somebody has typed in it, even after a server turns up', async () => {
    const { rerender } = await drawn(<ConnectToServer onConnected={vi.fn()} />);

    await userEvent.type(screen.getByLabelText('Server address'), 'valence.home', { delay: null });
    rerender(<ConnectToServer onConnected={vi.fn()} found={['http://localhost:8420']} />);
    await userEvent.clear(screen.getByLabelText('Server address'));

    expect(screen.getByLabelText('Server address')).toBeInTheDocument();
  });

  it('shows the box at once where there is nothing to choose, or an address to correct', async () => {
    const { unmount } = await drawn(<ConnectToServer onConnected={vi.fn()} />);

    expect(screen.getByLabelText('Server address')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Another address' })).not.toBeInTheDocument();
    unmount();

    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        found={['http://localhost:8420']}
        startWith="valence.example.com"
        couldNotReach="valence.example.com"
      />,
    );

    expect(screen.getByLabelText('Server address')).toHaveValue('valence.example.com');
  });
});

describe('what it heard on the network', () => {
  const MEDIA_BOX = { address: 'http://192.168.1.224:8420', name: 'Valence on media-box' };

  it('offers a server announced elsewhere on the network, by the name it announced', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} nearby={[MEDIA_BOX]} />);

    const heard = screen.getByRole('region', { name: 'Found on your network' });

    expect(heard).toHaveTextContent('Valence on media-box');
    expect(heard).toHaveTextContent('192.168.1.224:8420');
  });

  it('connects to it when pressed, since it answered before it was offered', async () => {
    const onConnected = vi.fn();
    const reach = answering();

    await drawn(<ConnectToServer onConnected={onConnected} reach={reach} nearby={[MEDIA_BOX]} />);

    await userEvent.click(screen.getByRole('button', { name: /Valence on media-box/u }));

    expect(onConnected).toHaveBeenCalledWith('http://192.168.1.224:8420');
    expect(reach).not.toHaveBeenCalled();
  });

  it('lists it with the one on this machine, which comes first, under one heading', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        found={['http://localhost:8420']}
        nearby={[MEDIA_BOX]}
      />,
    );

    const found = screen.getByRole('region', { name: 'Found on your network' });

    expect(found).toHaveTextContent(/localhost:8420.*Valence on media-box/u);
    expect(screen.getAllByRole('region')).toHaveLength(1);
  });
});

describe('how it is laid out', () => {
  it('splits what it found from what was used before only where there are both', async () => {
    const both = await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        found={['http://localhost:8420']}
        recent={['https://demo.getvalence.app']}
      />,
    );

    expect(screen.getByRole('separator')).toBeInTheDocument();
    both.unmount();

    const alone = await drawn(
      <ConnectToServer onConnected={vi.fn()} found={['http://localhost:8420']} />,
    );

    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    alone.unmount();

    await drawn(<ConnectToServer onConnected={vi.fn()} recent={['https://demo.getvalence.app']} />);

    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });
});

describe('what it was pointed at before', () => {
  it('offers the servers used before, so nobody types an address twice', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} recent={['https://demo.getvalence.app']} />);

    expect(screen.getByRole('region', { name: 'Recently used' })).toHaveTextContent(
      'demo.getvalence.app',
    );
  });

  it('offers one by the name it was known by, its address beneath, and Valence for one unbranded', async () => {
    rememberServerName('http://192.168.1.36:8433', 'Home Cinema on studio', true);
    rememberServerName('http://localhost:8431', null, false);

    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        recent={['http://192.168.1.36:8433', 'http://localhost:8431']}
      />,
    );

    const recent = screen.getByRole('region', { name: 'Recently used' });

    expect(recent).toHaveTextContent('Home Cinema on studio192.168.1.36:8433');
    expect(recent).toHaveTextContent('Valence');
    expect(recent).toHaveTextContent('localhost:8431');
  });

  it('draws each server’s sign-in picture behind its own choice, and none for one without', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        recent={['http://localhost:8431', 'http://localhost:8433']}
        readBackdrop={(address) =>
          Promise.resolve(address.endsWith('8431') ? `${address}/picture` : null)
        }
      />,
    );

    const withOne = screen.getByRole('button', { name: 'localhost:8431' });

    await waitFor(() => {
      expect(withOne.querySelector('[data-backdrop]')).toHaveAttribute(
        'data-backdrop',
        'http://localhost:8431/picture',
      );
    });
    expect(
      screen.getByRole('button', { name: 'localhost:8433' }).querySelector('[data-backdrop]'),
    ).toBeNull();
  });

  it('keeps a brand whole that happens to end in its port', async () => {
    rememberServerName('http://studio:8433', 'Cinema (8433)', false);

    await drawn(<ConnectToServer onConnected={vi.fn()} recent={['http://studio:8433']} />);

    expect(screen.getByRole('region', { name: 'Recently used' })).toHaveTextContent(
      'Cinema (8433)studio:8433',
    );
  });

  it('names a server found on this machine by its brand, with its logo, once it answers', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        found={['http://localhost:8433']}
        readBrand={() =>
          Promise.resolve({ name: 'Home Cinema', logo: 'data:image/png;base64,cG5n' })
        }
      />,
    );

    const found = screen.getByRole('region', { name: 'Found on your network' });

    await waitFor(() => {
      expect(found).toHaveTextContent('Home Cinemalocalhost:8433');
    });
    expect(screen.getByRole('img', { name: 'Home Cinema’s logo' })).toBeInTheDocument();
  });

  it('tries one when pressed, since it may not have answered in a while', async () => {
    const onConnected = vi.fn();
    const reach = answering();

    await drawn(
      <ConnectToServer
        onConnected={onConnected}
        reach={reach}
        recent={['https://demo.getvalence.app']}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'demo.getvalence.app' }));

    await waitFor(() => {
      expect(onConnected).toHaveBeenCalledWith('https://demo.getvalence.app');
    });
    expect(reach).toHaveBeenCalledWith('https://demo.getvalence.app');
  });

  it('says so where one used before no longer answers, and leaves it in the box to correct', async () => {
    const onConnected = vi.fn();

    await drawn(
      <ConnectToServer
        onConnected={onConnected}
        reach={vi.fn(() => Promise.resolve(false))}
        recent={['https://demo.getvalence.app']}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'demo.getvalence.app' }));

    expect(
      await screen.findByText(/Couldn’t connect to https:\/\/demo\.getvalence\.app/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Server address')).toHaveValue('https://demo.getvalence.app');
    expect(onConnected).not.toHaveBeenCalled();
  });

  it('does not offer one again that is already offered as found', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        found={['http://localhost:8420']}
        recent={['http://localhost:8420']}
      />,
    );

    expect(screen.queryByRole('region', { name: 'Recently used' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'localhost:8420' })).toHaveLength(1);
  });
});

describe('the foot', () => {
  it('names this build, for whoever is about to report something', async () => {
    await drawn(
      <ConnectToServer
        onConnected={vi.fn()}
        build="Valence 1.2.0 (2ae1bc1) · arm64 · Electron 33.0.0 · Chromium 130.0.0"
      />,
    );

    expect(
      screen.getByText('Valence 1.2.0 (2ae1bc1) · arm64 · Electron 33.0.0 · Chromium 130.0.0'),
    ).toBeInTheDocument();
  });

  it('signs itself where there is no build to name', async () => {
    await drawn(<ConnectToServer onConnected={vi.fn()} />);

    expect(screen.getByText('© Valence')).toBeInTheDocument();
  });
});
