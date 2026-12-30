import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { DownloadClientDialog } from './DownloadClientDialog';
import { GIVE_UP_DEFAULTS } from '@ValenceContracts/schemas/GiveUpRules';
import type { DownloadClient } from '@ValenceContracts/schemas/DownloadClient';
import type * as Clients from '@ValenceClient/requests/fetchDownloadClients';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';

const addDownloadClient = vi.fn<typeof Clients.addDownloadClient>();
const changeDownloadClient = vi.fn<typeof Clients.changeDownloadClient>();
const tryDownloadClient = vi.fn<typeof Clients.tryDownloadClient>();

const fetchPluginContributions = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({ fetchPluginContributions }));

const fetchGiveUpRules = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/requests/fetchGiveUpRules', () => ({
  fetchGiveUpRules,
  changeGiveUpRules: vi.fn(),
}));

vi.mock('@ValenceClient/requests/fetchDownloadClients', () => ({
  addDownloadClient: (...given: Parameters<typeof Clients.addDownloadClient>) =>
    addDownloadClient(...given),
  changeDownloadClient: (...given: Parameters<typeof Clients.changeDownloadClient>) =>
    changeDownloadClient(...given),
  tryDownloadClient: (...given: Parameters<typeof Clients.tryDownloadClient>) =>
    tryDownloadClient(...given),
}));

const KEPT: DownloadClient = {
  id: '0f8fad5b-d9cb-469f-a165-70867728950e',
  name: 'Seedbox',
  kind: 'qbittorrent',
  plugin: null,
  url: 'http://seedbox:8080',
  username: 'admin',
  hasPassword: true,
  hasApiKey: false,
  remotePath: '',
  localPath: '',
  categories: {
    movies: 'valence-films',
    shows: 'valence-series',
    music: 'valence-music',
    books: 'valence-books',
  },
  priority: 25,
  isEnabled: true,
  giveUpRules: {},
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
};

beforeEach(() => {
  fetchGiveUpRules.mockReset().mockResolvedValue(GIVE_UP_DEFAULTS);
  fetchPluginContributions.mockReset().mockResolvedValue(somePluginContributions());
  addDownloadClient.mockReset().mockResolvedValue({ value: KEPT, refusal: null });
  changeDownloadClient.mockReset().mockResolvedValue({ value: KEPT, refusal: null });
  tryDownloadClient.mockReset().mockResolvedValue({
    value: { isWorking: true, problem: null, problemCode: null, version: 'v5.0.1' },
    refusal: null,
  });
});

/**
 * Opens the dialog on a client, or on a new one.
 */
const open = (client: DownloadClient | null = null) => {
  const handlers = { onClose: vi.fn(), onSaved: vi.fn() };
  const shown = renderInAnAddress(<DownloadClientDialog isOpen client={client} {...handlers} />);

  return { ...handlers, ...shown };
};

/**
 * Chooses which kind of client to add, from the list the dialog opens on.
 */
const choose = async (user: ReturnType<typeof userEvent.setup>, kind: string) => {
  await user.click(await screen.findByRole('button', { name: kind }));
};

/**
 * Fills in where a new client is.
 */
const fillIn = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.clear(screen.getByRole('textbox', { name: 'Address' }));
  await user.type(screen.getByRole('textbox', { name: 'Address' }), 'http://localhost:18080');
};

/**
 * Turns to one of the dialog's tabs.
 */
const turnTo = async (user: ReturnType<typeof userEvent.setup>, tab: string) => {
  await user.click(screen.getByRole('tab', { name: tab }));
};

describe('DownloadClientDialog', () => {
  it('asks which kind of client to add before anything else', async () => {
    open();

    for (const kind of ['qBittorrent', 'Transmission', 'SABnzbd', 'NZBGet', 'Direct downloads']) {
      expect(await screen.findByRole('button', { name: kind })).toBeInTheDocument();
    }
    expect(screen.getByRole('heading', { name: 'Add a download client' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Address' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add client' })).not.toBeInTheDocument();
  });

  it('adds a qBittorrent client, named for what it is, with its login', async () => {
    const user = userEvent.setup({ delay: null });
    const { onSaved, onClose } = open();

    await choose(user, 'qBittorrent');

    expect(screen.getByRole('heading', { name: 'Add qBittorrent' })).toBeInTheDocument();

    await fillIn(user);
    await user.type(screen.getByRole('textbox', { name: 'Username' }), 'admin');
    await user.type(screen.getByLabelText('Password', { selector: 'input' }), 'secret');
    await turnTo(user, 'Downloads');
    await user.type(screen.getByRole('textbox', { name: 'Path in the client' }), '/downloads');
    await user.type(
      screen.getByRole('textbox', { name: 'Path in Valence' }),
      '/Users/marques/Downloads/Valence',
    );
    await user.click(screen.getByRole('button', { name: 'Add client' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(KEPT);
    });
    expect(onClose).toHaveBeenCalled();
    expect(addDownloadClient).toHaveBeenCalledWith({
      kind: 'qbittorrent',
      plugin: null,
      name: 'qBittorrent',
      url: 'http://localhost:18080',
      username: 'admin',
      password: 'secret',
      apiKey: '',
      categories: {
        movies: 'valence-films',
        shows: 'valence-series',
        music: 'valence-music',
        books: 'valence-books',
      },
      remotePath: '/downloads',
      localPath: '/Users/marques/Downloads/Valence',
      priority: 25,
      isEnabled: true,
      giveUpRules: {},
    });
  });

  it('asks SABnzbd for its API key instead of a login', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'SABnzbd');

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('SABnzbd');
    expect(screen.getByRole('textbox', { name: 'Address' })).toHaveValue('http://sabnzbd:8080');
    expect(screen.getByLabelText('API key', { selector: 'input' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Username' })).not.toBeInTheDocument();
  });

  it('calls Transmission’s categories labels', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'Transmission');
    await turnTo(user, 'Labels');

    expect(
      screen.getByText(/label Valence adds to downloads for each library type/),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Series' })).toHaveValue('valence-series');
  });

  it('asks direct downloads only for the folder it saves into', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'Direct downloads');

    expect(screen.queryByRole('textbox', { name: 'Address' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Username' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Folders' })).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'Download folder' }), '/downloads');
    await user.click(screen.getByRole('button', { name: 'Add client' }));

    await waitFor(() => {
      expect(addDownloadClient).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'direct', url: '', localPath: '/downloads' }),
      );
    });
  });

  it('goes back to the choice, keeping a name somebody typed', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await user.clear(screen.getByRole('textbox', { name: 'Name' }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Seedbox');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await choose(user, 'NZBGet');

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Seedbox');
    expect(screen.getByRole('textbox', { name: 'Address' })).toHaveValue('http://nzbget:6789');
  });

  it('opens on the choice to add another, not on the one last added', async () => {
    const user = userEvent.setup({ delay: null });
    const handlers = { onClose: vi.fn(), onSaved: vi.fn() };
    const { rerender } = renderInAnAddress(
      <DownloadClientDialog isOpen client={null} {...handlers} />,
    );

    await choose(user, 'qBittorrent');
    await user.type(screen.getByRole('textbox', { name: 'Username' }), 'admin');
    rerender(<DownloadClientDialog isOpen={false} client={null} {...handlers} />);
    rerender(<DownloadClientDialog isOpen client={null} {...handlers} />);
    await choose(user, 'qBittorrent');

    expect(await screen.findByRole('textbox', { name: 'Username' })).toHaveValue('');
  });

  it('says nothing of a test left running when it was closed, once it opens again', async () => {
    const user = userEvent.setup({ delay: null });
    const handlers = { onClose: vi.fn(), onSaved: vi.fn() };
    let answer: (value: Awaited<ReturnType<typeof Clients.tryDownloadClient>>) => void = () => {};

    tryDownloadClient.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const { rerender } = renderInAnAddress(
      <DownloadClientDialog isOpen client={null} {...handlers} />,
    );

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));
    rerender(<DownloadClientDialog isOpen={false} client={null} {...handlers} />);
    rerender(<DownloadClientDialog isOpen client={null} {...handlers} />);
    await choose(user, 'qBittorrent');

    answer({
      value: { isWorking: true, problem: null, problemCode: null, version: 'v5.0.1' },
      refusal: null,
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Test' })).toBeEnabled();
    });
    expect(screen.queryByText('Connected. The client is running v5.0.1.')).toBeNull();
  });

  it('shows a tick once it answered', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByText('Connected. The client is running v5.0.1.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Test' }).querySelector('.text-success'),
    ).not.toBeNull();
  });

  it('says why it did not answer, beside the buttons', async () => {
    tryDownloadClient.mockResolvedValue({
      value: {
        isWorking: false,
        problem: verbatimMessage('qBittorrent rejected the username or password'),
        problemCode: null,
        version: null,
      },
      refusal: null,
    });

    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'qBittorrent rejected the username or password',
    );
    expect(
      screen.getByRole('button', { name: 'Test' }).querySelector('.text-error'),
    ).not.toBeNull();
  });

  it('still says something where no reason was given', async () => {
    tryDownloadClient.mockResolvedValueOnce({
      value: { isWorking: false, problem: null, problemCode: null, version: null },
      refusal: null,
    });
    tryDownloadClient.mockResolvedValueOnce({
      value: null,
      refusal: { message: 'Requests are turned off.' },
    });
    tryDownloadClient.mockResolvedValueOnce({ value: null, refusal: null });

    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('It didn’t respond.');

    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByText('Requests are turned off.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByText('Couldn’t run the test.')).toBeInTheDocument();
  });

  it('forgets how the last try went once something changes', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));
    await screen.findByText('Connected. The client is running v5.0.1.');
    await turnTo(user, 'Categories');
    await user.type(screen.getByRole('textbox', { name: 'Books' }), 's');

    expect(screen.getByRole('button', { name: 'Test' }).querySelector('.text-success')).toBeNull();
  });

  it('says what is wrong before trying or saving anything', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await user.clear(screen.getByRole('textbox', { name: 'Name' }));
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByText('Give the client a name.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add client' })).toBeDisabled();
    expect(tryDownloadClient).not.toHaveBeenCalled();
    expect(addDownloadClient).not.toHaveBeenCalled();
  });

  it('turns to the tab that says what stops it being tried', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await turnTo(user, 'Downloads');
    await user.type(screen.getByRole('textbox', { name: 'Path in the client' }), '/downloads');
    await turnTo(user, 'Connection');
    await user.click(screen.getByRole('button', { name: 'Test' }));

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Downloads' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
    expect(tryDownloadClient).not.toHaveBeenCalled();
  });

  it('says why it could not be saved', async () => {
    addDownloadClient.mockResolvedValueOnce({
      value: null,
      refusal: { message: 'Requests are turned off.' },
    });
    addDownloadClient.mockResolvedValueOnce({ value: null, refusal: null });

    const user = userEvent.setup({ delay: null });
    const { onSaved } = open();

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Add client' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Requests are turned off.');

    await user.click(screen.getByRole('button', { name: 'Add client' }));

    expect(await screen.findByText('Couldn’t save that.')).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('changes a kept client, keeping its password unless a new one is typed', async () => {
    const user = userEvent.setup({ delay: null });

    open(KEPT);

    expect(screen.getByRole('heading', { name: 'Edit Seedbox' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'SABnzbd' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    expect(screen.getByText(/A password is saved/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.click(screen.getByRole('switch', { name: 'Enabled' }));
    await user.click(screen.getByRole('button', { name: 'Test' }));

    await waitFor(() => {
      expect(tryDownloadClient).toHaveBeenCalledWith(
        expect.objectContaining({ password: '', isEnabled: false }),
        KEPT.id,
      );
    });

    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changeDownloadClient).toHaveBeenCalledWith(
        KEPT.id,
        expect.objectContaining({ name: 'Seedbox', password: '' }),
      );
    });
  });

  it('says a kept SABnzbd has its key', () => {
    open({ ...KEPT, kind: 'sabnzbd', hasPassword: false, hasApiKey: true });

    expect(screen.getByText(/A key is saved/)).toBeInTheDocument();
  });

  it('opens afresh on another client', () => {
    const { rerender, onClose, onSaved } = open(KEPT);

    rerender(
      <DownloadClientDialog
        isOpen
        client={{ ...KEPT, id: '7c9e6679-7425-40de-944b-e07fc1f90ae7', name: 'Other' }}
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Other');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadClientDialog.displayName).toBe('DownloadClientDialog');
  });

  it('follows the Rules page until a rule is changed, keeping only what it changes', async () => {
    fetchGiveUpRules.mockResolvedValue({ ...GIVE_UP_DEFAULTS, stalledMinutes: 720 });

    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await fillIn(user);
    await turnTo(user, 'Rules');

    expect(await screen.findByText('Default (Twelve hours)')).toBeInTheDocument();
    expect(screen.getByText('Nothing to import')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: /Too slow/ }));
    await user.click(await screen.findByRole('option', { name: 'Never' }));
    await user.click(screen.getByRole('button', { name: 'Add client' }));

    await waitFor(() => {
      expect(addDownloadClient).toHaveBeenCalledWith(
        expect.objectContaining({ giveUpRules: { slowMinutes: null } }),
      );
    });
  });

  it('shows a Usenet client only the rule for being too slow', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'SABnzbd');
    await turnTo(user, 'Rules');

    expect(screen.getByText('Too slow')).toBeInTheDocument();
    expect(screen.queryByText('Stalled')).not.toBeInTheDocument();
    expect(screen.queryByText('Nothing to import')).not.toBeInTheDocument();
    expect(screen.getByText(/so this client only has Too slow/)).toBeInTheDocument();
  });

  it('drops the torrent rules of a client that turns out to fetch something else', async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await choose(user, 'qBittorrent');
    await turnTo(user, 'Rules');
    await user.click(screen.getByRole('combobox', { name: /Stalled/ }));
    await user.click(await screen.findByRole('option', { name: 'Never' }));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await choose(user, 'SABnzbd');
    await user.type(screen.getByLabelText('API key', { selector: 'input' }), 'key');
    await user.click(screen.getByRole('button', { name: 'Add client' }));

    await waitFor(() => {
      expect(addDownloadClient).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'sabnzbd', giveUpRules: {} }),
      );
    });
  });

  describe('a download client a plugin offers', () => {
    const OFFERED = {
      pluginId: 'example-files',
      pluginName: 'Example files plugin',
      clientId: 'files',
      title: 'Example files',
      protocol: 'torrent' as const,
    };

    it('lists no plugin’s client where no plugin offers one', async () => {
      open();

      await waitFor(() => {
        expect(fetchPluginContributions).toHaveBeenCalled();
      });
      expect(screen.queryByRole('button', { name: 'Example files' })).not.toBeInTheDocument();
    });

    it('adds one with only its folder, and no address or login', async () => {
      fetchPluginContributions.mockResolvedValue(
        somePluginContributions({ downloadClients: [OFFERED] }),
      );

      const user = userEvent.setup({ delay: null });

      open();

      await choose(user, 'Example files');

      expect(screen.getByText('Example files plugin')).toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Address' })).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Username' })).not.toBeInTheDocument();

      await user.type(screen.getByRole('textbox', { name: 'Download folder' }), '/downloads');
      await user.click(screen.getByRole('button', { name: 'Add client' }));

      await waitFor(() => {
        expect(addDownloadClient).toHaveBeenCalledWith(
          expect.objectContaining({
            kind: 'plugin',
            plugin: { id: 'example-files', clientId: 'files', protocol: 'torrent' },
            name: 'Example files',
            url: '',
            localPath: '/downloads',
          }),
        );
      });
    });

    it('says why a client whose plugin is off can’t be changed', async () => {
      fetchPluginContributions.mockResolvedValue(somePluginContributions({ downloadClients: [] }));

      open({
        ...KEPT,
        kind: 'plugin',
        url: '',
        localPath: '/downloads',
        plugin: { id: 'example-files', clientId: 'files', protocol: 'torrent' },
      });

      expect(await screen.findByText(/turned off or removed/)).toBeInTheDocument();
    });
  });
});
