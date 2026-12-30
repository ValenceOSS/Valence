import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AddLiveSourceDialog } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/AddLiveSourceDialog/AddLiveSourceDialog';
import { XTREAM_USER_AGENTS } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamUserAgentField/XTREAM_USER_AGENTS';

const readXtreamCategories = vi.hoisted(() => vi.fn());
const addLiveSource = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/readXtreamCategories', () => ({ readXtreamCategories }));
vi.mock('@ValenceClient/live/addLiveSource', () => ({ addLiveSource }));

const CATEGORIES = {
  account: { status: 'active', expiresAt: null, maxConnections: 2, activeConnections: null },
  categories: [
    { id: '1', name: 'UK | News', channelCount: 10, isAdult: false },
    { id: '2', name: 'UK | Sport', channelCount: 12, isAdult: false },
  ],
  chosen: null,
};

const drawn = () => {
  const onAdded = vi.fn();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddLiveSourceDialog isOpen onClose={vi.fn()} onAdded={onAdded} />
    </QueryClientProvider>,
  );

  return { onAdded };
};

const signIn = async (password = 'secret') => {
  await userEvent.click(screen.getByRole('button', { name: 'Xtream' }));
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Server address' }),
    'http://line.example.com:8080',
    { delay: null },
  );
  await userEvent.type(screen.getByRole('textbox', { name: 'Username' }), 'someone', {
    delay: null,
  });
  await userEvent.type(screen.getByLabelText('Password'), password, { delay: null });
  await userEvent.click(screen.getByRole('button', { name: 'Choose categories' }));
};

describe('AddLiveSourceDialog', () => {
  it('gives a playlist one row, and its form a choice of a link or a file', async () => {
    drawn();

    expect(screen.queryByRole('button', { name: 'Playlist file' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'M3U playlist' }));

    expect(screen.getByRole('textbox', { name: 'Playlist address' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'From a file' }));

    expect(screen.queryByRole('textbox', { name: 'Playlist address' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Choose a playlist').length).toBeGreaterThan(0);
  });

  it('opens on what can be added, each saying what it is for, and opens the form of the one chosen', async () => {
    drawn();

    const kinds = screen.getByRole('group', { name: 'What to add' });

    expect(kinds).toHaveTextContent('A link to one, or a playlist file to upload.');
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Tuner' }));

    expect(screen.getByRole('textbox', { name: 'Tuner address' })).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByRole('group', { name: 'What to add' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Tuner address' })).not.toBeInTheDocument();
  });
});

describe('AddLiveSourceDialog with an Xtream provider', () => {
  beforeEach(() => {
    readXtreamCategories.mockReset();
    addLiveSource.mockReset();
  });

  it('signs in first, then adds only the categories ticked', async () => {
    readXtreamCategories.mockResolvedValue({ value: CATEGORIES, refusal: null });
    addLiveSource.mockResolvedValue({
      value: { id: 'new', name: 'line.example.com', channelCount: 12, isAdult: false },
      refusal: null,
    });
    const { onAdded } = drawn();

    await signIn();

    expect(readXtreamCategories).toHaveBeenCalledWith({
      address: 'http://line.example.com:8080',
      username: 'someone',
      password: 'secret',
    });
    expect(await screen.findByText('Signed in as someone')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: /UK \| Sport/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(onAdded).toHaveBeenCalled();
    });
    expect(addLiveSource).toHaveBeenCalledWith({
      kind: 'xtream',
      name: 'line.example.com',
      address: 'http://line.example.com:8080',
      username: 'someone',
      password: 'secret',
      categoryIds: ['2'],
      guideUrl: null,
    });
  });

  it('signs in and adds as the user agent chosen with the account', async () => {
    readXtreamCategories.mockResolvedValue({ value: CATEGORIES, refusal: null });
    addLiveSource.mockResolvedValue({
      value: { id: 'new', name: 'line.example.com', channelCount: 12, isAdult: false },
      refusal: null,
    });
    drawn();

    await userEvent.click(screen.getByRole('button', { name: 'Xtream' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Server address' }),
      'http://line.example.com:8080',
      { delay: null },
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Username' }), 'someone', {
      delay: null,
    });
    await userEvent.type(screen.getByLabelText('Password'), 'secret', { delay: null });
    await userEvent.click(screen.getByRole('combobox', { name: 'User agent' }));
    await userEvent.click(
      await screen.findByRole('option', { name: 'VLC VLC/3.0.24 LibVLC/3.0.24' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Choose categories' }));

    expect(readXtreamCategories).toHaveBeenCalledWith(
      expect.objectContaining({ userAgent: XTREAM_USER_AGENTS.vlc }),
    );

    await userEvent.click(await screen.findByRole('checkbox', { name: /UK \| Sport/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(addLiveSource).toHaveBeenCalledWith(
        expect.objectContaining({ userAgent: XTREAM_USER_AGENTS.vlc }),
      );
    });
  });

  it('asks for a category before adding, and clears the request once one is ticked', async () => {
    readXtreamCategories.mockResolvedValue({ value: CATEGORIES, refusal: null });
    drawn();

    await signIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Add' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Choose at least one category.');

    await userEvent.click(screen.getByRole('checkbox', { name: /UK \| News/ }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(addLiveSource).not.toHaveBeenCalled();
  });

  it('says why the provider refused, and stays on the sign-in', async () => {
    readXtreamCategories.mockResolvedValue({
      value: null,
      refusal: { message: 'The provider didn’t accept that username and password.' },
    });
    drawn();

    await signIn('wrong');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The provider didn’t accept that username and password.',
    );
    expect(screen.getByRole('textbox', { name: 'Server address' })).toBeInTheDocument();
  });

  it('asks for all three before signing in', async () => {
    drawn();

    await userEvent.click(screen.getByRole('button', { name: 'Xtream' }));
    await userEvent.click(screen.getByRole('button', { name: 'Choose categories' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Fill in the server address, username and password.',
    );
    expect(readXtreamCategories).not.toHaveBeenCalled();
  });

  it('goes back from the categories to the sign-in, not to what to add', async () => {
    readXtreamCategories.mockResolvedValue({ value: CATEGORIES, refusal: null });
    drawn();

    await signIn();
    await screen.findByText('Signed in as someone');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByRole('textbox', { name: 'Username' })).toHaveValue('someone');
    expect(screen.queryByText('Signed in as someone')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'What to add' })).not.toBeInTheDocument();
  });

  it('takes the account from a pasted playlist link where none is typed', async () => {
    readXtreamCategories.mockResolvedValue({ value: CATEGORIES, refusal: null });
    drawn();

    await userEvent.click(screen.getByRole('button', { name: 'Xtream' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Server address' }),
      'http://line.example.com:8080/get.php?username=someone&password=secret&type=m3u_plus',
      { delay: null },
    );
    await userEvent.click(screen.getByRole('button', { name: 'Choose categories' }));

    expect(readXtreamCategories).toHaveBeenCalledWith({
      address:
        'http://line.example.com:8080/get.php?username=someone&password=secret&type=m3u_plus',
      username: 'someone',
      password: 'secret',
    });
    expect(await screen.findByText('Signed in as someone')).toBeInTheDocument();
  });
});
