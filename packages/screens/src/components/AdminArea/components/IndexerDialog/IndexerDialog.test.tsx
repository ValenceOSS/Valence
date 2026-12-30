import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { IndexerDialog } from './IndexerDialog';
import type { Indexer, IndexerTest } from '@ValenceContracts/schemas/Indexer';
import type * as Indexers from '@ValenceClient/requests/fetchIndexers';
import type * as Definitions from '@ValenceClient/requests/fetchDefinitions';
import type { IndexerDefinitionDetail } from '@ValenceContracts/schemas/IndexerDefinition';
import type { Library } from '@ValenceContracts/schemas/Library';
import { aLibrary } from '@ValenceClient/testing/aLibrary';

const addIndexer = vi.fn<typeof Indexers.addIndexer>();
const changeIndexer = vi.fn<typeof Indexers.changeIndexer>();
const tryIndexer = vi.fn<typeof Indexers.tryIndexer>();

const fetchDefinition = vi.fn<typeof Definitions.fetchDefinition>();

const fetchLibraries = vi.hoisted(() => vi.fn(() => Promise.resolve<Library[]>([])));

vi.mock('@ValenceClient/library/fetchLibrary', async (actual) => ({
  ...(await actual<object>()),
  fetchLibraries: () => fetchLibraries(),
}));

vi.mock('@ValenceClient/requests/fetchDefinitions', () => ({
  fetchDefinition: (...given: Parameters<typeof Definitions.fetchDefinition>) =>
    fetchDefinition(...given),
  fetchCatalogue: vi.fn(),
  refreshCatalogue: vi.fn(),
}));

vi.mock('@ValenceClient/requests/fetchIndexers', () => ({
  addIndexer: (...given: Parameters<typeof Indexers.addIndexer>) => addIndexer(...given),
  changeIndexer: (...given: Parameters<typeof Indexers.changeIndexer>) => changeIndexer(...given),
  tryIndexer: (...given: Parameters<typeof Indexers.tryIndexer>) => tryIndexer(...given),
}));

const KEPT: Indexer = {
  id: '0f8fad5b-d9cb-469f-a165-70867728950e',
  name: 'Jackett',
  kind: 'torznab',
  url: 'http://jackett:9117/',
  hasApiKey: true,
  definitionId: null,
  settings: {},
  secretsSet: [],
  privacy: null,
  priority: 25,
  isEnabled: true,
  categories: [],
  requestsPerMinute: null,
  timeoutSeconds: 30,
  capabilities: {
    categories: [
      { id: 2000, name: 'Movies', subcategories: [] },
      { id: 5000, name: 'TV', subcategories: [] },
    ],
    modes: [{ mode: 'search', parameters: ['q'] }],
    limit: null,
  },
  failures: 0,
  lastProblem: null,
  lastProblemCode: null,
  lastFailedAt: null,
  turnedOffBecause: null,
  sourceAppId: null,
  sourceIndexerId: null,
  libraryIds: [],
  removesWhenDone: null,
  seedSeconds: null,
  seedRatio: null,
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
};

const WORKING: IndexerTest = {
  isWorking: true,
  problem: null,
  problemCode: null,
  capabilities: { categories: [], modes: [{ mode: 'movie', parameters: ['q'] }], limit: null },
  captcha: null,
};

/**
 * Opens the dialog on an indexer, or on a new one.
 */
const open = (indexer: Indexer | null = null) => {
  const handlers = { onClose: vi.fn(), onSaved: vi.fn() };

  renderInAnAddress(<IndexerDialog isOpen indexer={indexer} {...handlers} />);

  return handlers;
};

/**
 * Opens one of the dialog's tabs.
 *
 * @param user - Who is pressing.
 * @param name - The tab.
 */
const openTab = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.getByRole('tab', { name }));
};

/**
 * Chooses which kind of generic indexer it is.
 *
 * @param user - Who is pressing.
 * @param name - The kind.
 */
const chooseKind = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.getByRole('combobox', { name: 'Kind' }));
  await user.click(await screen.findByRole('option', { name }));
};

/**
 * Fills in what a new indexer needs.
 */
const fillIn = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByRole('textbox', { name: /Name/ }), 'UsenetSite');
  await user.type(screen.getByRole('textbox', { name: /Address/ }), 'https://api.usenet.example');
  await user.type(screen.getByLabelText(/API key/, { selector: 'input' }), 'a-key');
};

const SITE: IndexerDefinitionDetail = {
  id: 'russiantracker',
  name: 'RussianTracker',
  description: 'A Russian tracker',
  language: 'ru-RU',
  privacy: 'private',
  protocol: 'torrent',
  categories: ['TV'],
  links: ['https://russian.example/', 'https://russian-mirror.example/'],
  settings: [
    {
      name: 'username',
      kind: 'text',
      label: 'Username',
      detail: null,
      default: null,
      options: [],
      isSecret: false,
    },
    {
      name: 'password',
      kind: 'password',
      label: 'Password',
      detail: null,
      default: null,
      options: [],
      isSecret: true,
    },
    {
      name: 'freeleech',
      kind: 'checkbox',
      label: 'Freeleech only',
      detail: null,
      default: false,
      options: [],
      isSecret: false,
    },
    {
      name: 'note',
      kind: 'info',
      label: 'About',
      detail: 'Mind the ratio.',
      default: null,
      options: [],
      isSecret: false,
    },
  ],
  standardCategories: [
    { id: 5000, name: 'TV', subcategories: [] },
    { id: 100_001, name: 'Сериалы', subcategories: [] },
  ],
  hasCaptcha: true,
  isBehindCloudflare: false,
};

beforeEach(() => {
  fetchDefinition.mockReset().mockResolvedValue(SITE);
  addIndexer.mockReset().mockResolvedValue({ value: KEPT, refusal: null });
  changeIndexer.mockReset().mockResolvedValue({ value: KEPT, refusal: null });
  tryIndexer.mockReset().mockResolvedValue({ value: WORKING, refusal: null });
});

describe('IndexerDialog', () => {
  it('adds an indexer, and says it was kept', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    const { onSaved, onClose } = open();

    await chooseKind(user, 'Newznab');
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Add indexer' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(KEPT);
    });
    expect(addIndexer).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'newznab', name: 'UsenetSite', apiKey: 'a-key' }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it('says what is wrong with the form before sending anything', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    expect(screen.getByRole('button', { name: 'Add indexer' })).toBeDisabled();

    await user.click(screen.getByRole('textbox', { name: 'Name' }));
    await user.tab();

    expect(await screen.findByText('Give the indexer a name.')).toBeInTheDocument();
    expect(addIndexer).not.toHaveBeenCalled();
  });

  it('says why the server refused it', async () => {
    addIndexer.mockResolvedValue({
      value: null,
      refusal: { message: 'That isn’t a valid indexer.' },
    });

    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    const { onSaved } = open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Add indexer' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That isn’t a valid indexer.');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('still says something where the server gave no reason', async () => {
    addIndexer.mockResolvedValue({ value: null, refusal: null });

    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Add indexer' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t save that.');
  });

  it('tries an indexer before it is kept, saying what it can search', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByText('Connected. Can search movie.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Test' }).querySelector('.text-success'),
    ).not.toBeNull();
    expect(tryIndexer).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'UsenetSite' }),
      undefined,
    );
  });

  it('says why an indexer did not answer when tried', async () => {
    tryIndexer.mockResolvedValue({
      value: {
        isWorking: false,
        problem: verbatimMessage('The indexer rejected the API key'),
        problemCode: null,
        capabilities: null,
        captcha: null,
      },
      refusal: null,
    });

    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('The indexer rejected the API key');
    expect(
      screen.getByRole('button', { name: 'Test' }).querySelector('.text-error'),
    ).not.toBeNull();
  });

  it('spins while it is being tried', async () => {
    let answer: (tried: Awaited<ReturnType<typeof Indexers.tryIndexer>>) => void = () => undefined;

    tryIndexer.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(screen.getByRole('button', { name: 'Test' })).toHaveAttribute('aria-busy', 'true');

    answer({ value: WORKING, refusal: null });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Test' })).not.toHaveAttribute('aria-busy');
    });
  });

  it('forgets how it went once something is changed, but not for a category', async () => {
    tryIndexer.mockResolvedValue({
      value: {
        ...WORKING,
        capabilities: {
          categories: [{ id: 2000, name: 'Movies', subcategories: [] }],
          modes: [],
          limit: null,
        },
      },
      refusal: null,
    });

    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));
    await screen.findByText('Connected. Supports keyword search.');
    await openTab(user, 'Searching');
    await user.click(screen.getByRole('button', { name: 'All' }));
    await user.click(screen.getByRole('checkbox', { name: 'Movies' }));

    const tryButton = screen.getByRole('button', { name: 'Test' });

    expect(tryButton.querySelector('.text-success')).not.toBeNull();

    await openTab(user, 'Connection');
    await user.type(screen.getByRole('textbox', { name: /Name/ }), 'x');

    expect(tryButton.querySelector('.text-success')).toBeNull();
    expect(screen.queryByText(/Connection succeeded/)).not.toBeInTheDocument();
  });

  it('says where trying it was refused altogether', async () => {
    tryIndexer.mockResolvedValue({ value: null, refusal: { message: 'Requests are turned off.' } });

    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Requests are turned off.');
  });

  it('tries nothing that is not filled in properly', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.click(screen.getByRole('button', { name: 'Test' }));

    expect(tryIndexer).not.toHaveBeenCalled();
  });

  it('changes a kept indexer without sending a key nobody typed', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open(KEPT);

    expect(screen.getByText(/An API key is saved/)).toBeInTheDocument();

    await openTab(user, 'Searching');
    await user.clear(screen.getByRole('spinbutton', { name: /Priority/ }));
    await user.type(screen.getByRole('spinbutton', { name: /Priority/ }), '3');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changeIndexer).toHaveBeenCalled();
    });

    const [id, change] = changeIndexer.mock.calls[0] ?? [];

    expect(id).toBe(KEPT.id);
    expect(change).toMatchObject({ priority: 3 });
    expect(change).not.toHaveProperty('apiKey');
  });

  it('sends a new key where somebody typed one', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open(KEPT);

    await user.type(screen.getByLabelText(/API key/, { selector: 'input' }), 'new-key');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changeIndexer).toHaveBeenCalledWith(
        KEPT.id,
        expect.objectContaining({ apiKey: 'new-key' }),
      );
    });
  });

  it('tries a change with the key already kept', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open(KEPT);

    await user.click(screen.getByRole('button', { name: 'Test' }));

    await waitFor(() => {
      expect(tryIndexer).toHaveBeenCalledWith(expect.objectContaining({ apiKey: '' }), KEPT.id);
    });
  });

  it('narrows the search to the categories chosen', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open(KEPT);

    await openTab(user, 'Searching');
    await user.click(screen.getByRole('button', { name: /All|selected/ }));
    await user.click(screen.getByRole('checkbox', { name: 'TV' }));
    await user.click(screen.getByRole('checkbox', { name: 'Movies' }));
    await user.click(screen.getByRole('checkbox', { name: 'TV' }));
    await openTab(user, 'Connection');
    await user.click(screen.getByRole('switch', { name: 'Enabled' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changeIndexer).toHaveBeenCalledWith(
        KEPT.id,
        expect.objectContaining({ categories: [2000], isEnabled: false }),
      );
    });
  });

  it('keeps an indexer to the libraries chosen for it', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    fetchLibraries.mockResolvedValue([
      aLibrary({ id: 'anime', name: 'Anime', kind: 'shows', takesRequests: true }),
      aLibrary({ id: 'films', name: 'Films', takesRequests: true }),
      aLibrary({ id: 'quiet', name: 'Home videos', takesRequests: false }),
    ]);
    open(KEPT);
    await openTab(user, 'Searching');
    expect(await screen.findByRole('switch', { name: 'Anime' })).toBeChecked();
    expect(screen.queryByRole('switch', { name: /Home videos/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: 'Anime' }));

    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changeIndexer).toHaveBeenCalledWith(
        KEPT.id,
        expect.objectContaining({ libraryIds: ['films'] }),
      );
    });

    fetchLibraries.mockResolvedValue([]);
  });

  it('closes from the cross, offering no cancel, and saves nothing until something changes', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onClose } = open(KEPT);

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.click(screen.getByRole('switch', { name: 'Enabled' }));

    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();

    await user.click(screen.getByRole('switch', { name: 'Enabled' }));

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(IndexerDialog.displayName).toBe('IndexerDialog');
  });

  describe('a site from the catalogue', () => {
    /**
     * Opens the dialog on a site chosen from the catalogue, or on a kept one.
     */
    const openSite = (indexer: Indexer | null = null) => {
      const handlers = { onClose: vi.fn(), onSaved: vi.fn() };

      renderInAnAddress(
        <IndexerDialog
          isOpen
          indexer={indexer}
          start={
            indexer === null
              ? { kind: 'cardigann', definitionId: 'russiantracker', name: 'RussianTracker' }
              : null
          }
          {...handlers}
        />,
      );

      return handlers;
    };

    const KEPT_SITE: Indexer = {
      ...KEPT,
      kind: 'cardigann',
      name: 'RussianTracker',
      url: 'https://russian-mirror.example/',
      hasApiKey: false,
      definitionId: 'russiantracker',
      settings: { username: 'ada', freeleech: true },
      secretsSet: ['password'],
      privacy: 'private',
      capabilities: null,
    };

    it('asks for what the definition asks for, starting at its first address', async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });

      openSite();

      expect(await screen.findByText('A Russian tracker')).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: 'Address' })).toHaveTextContent(
        'https://russian.example/',
      );
      expect(screen.getByRole('textbox', { name: /Username/ })).toBeInTheDocument();
      expect(screen.queryByRole('combobox', { name: 'Kind' })).not.toBeInTheDocument();

      await user.hover(screen.getByRole('button', { name: 'About Freeleech only' }));

      expect(await screen.findByText('Mind the ratio.')).toBeInTheDocument();

      await openTab(user, 'Searching');
      await user.click(screen.getByRole('button', { name: 'All' }));

      expect(screen.getByRole('checkbox', { name: 'TV' })).toBeInTheDocument();
      expect(screen.queryByRole('checkbox', { name: 'Сериалы' })).not.toBeInTheDocument();
    });

    it('adds it with its definition, the address chosen, and its settings with their defaults', async () => {
      const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
      const { onSaved } = openSite();

      await user.type(await screen.findByRole('textbox', { name: /Username/ }), 'ada');
      await user.type(screen.getByLabelText(/Password/, { selector: 'input' }), 'hunter2');
      await user.click(screen.getByRole('combobox', { name: 'Address' }));
      await user.click(
        await screen.findByRole('option', { name: 'https://russian-mirror.example/' }),
      );
      await user.click(screen.getByRole('button', { name: 'Add indexer' }));

      await waitFor(() => {
        expect(onSaved).toHaveBeenCalled();
      });
      expect(addIndexer).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'cardigann',
          name: 'RussianTracker',
          url: 'https://russian-mirror.example/',
          definitionId: 'russiantracker',
          settings: { freeleech: false, username: 'ada', password: 'hunter2' },
        }),
      );
    });

    it('adds it at a custom address its definition does not list', async () => {
      const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
      const { onSaved } = openSite();

      await user.type(await screen.findByRole('textbox', { name: /Username/ }), 'ada');
      await user.type(screen.getByLabelText(/Password/, { selector: 'input' }), 'hunter2');
      expect(screen.queryByRole('textbox', { name: 'Custom address' })).not.toBeInTheDocument();
      await user.click(screen.getByRole('combobox', { name: 'Address' }));
      await user.click(await screen.findByRole('option', { name: 'Custom address' }));
      await user.type(
        screen.getByRole('textbox', { name: 'Custom address' }),
        'https://russian.new.example/',
      );
      await user.click(screen.getByRole('button', { name: 'Add indexer' }));

      await waitFor(() => {
        expect(onSaved).toHaveBeenCalled();
      });
      expect(addIndexer).toHaveBeenCalledWith(
        expect.objectContaining({ url: 'https://russian.new.example/' }),
      );
    });

    it('opens one saved at a custom address with that address to change', async () => {
      openSite({ ...KEPT_SITE, url: 'https://russian.new.example/' });

      expect(await screen.findByRole('textbox', { name: 'Custom address' })).toHaveValue(
        'https://russian.new.example/',
      );
      expect(screen.getByRole('combobox', { name: 'Address' })).toHaveTextContent('Custom address');
    });

    it('keeps a setting typed while it was being tried', async () => {
      let answer: (tried: Awaited<ReturnType<typeof Indexers.tryIndexer>>) => void = () =>
        undefined;

      tryIndexer.mockReturnValue(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );

      const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

      openSite();

      const username = await screen.findByRole('textbox', { name: /Username/ });

      await user.type(username, 'ad');
      await user.type(screen.getByLabelText(/Password/, { selector: 'input' }), 'hunter2');
      await user.click(screen.getByRole('button', { name: 'Test' }));
      await user.type(username, 'a');
      answer({ value: WORKING, refusal: null });
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test' })).not.toHaveAttribute('aria-busy');
      });
      await user.click(screen.getByRole('button', { name: 'Add indexer' }));

      await waitFor(() => {
        expect(addIndexer.mock.calls.at(-1)?.[0].settings).toMatchObject({ username: 'ada' });
      });
    });

    it('shows a kept secret as kept, and sends only what was changed', async () => {
      const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

      openSite(KEPT_SITE);

      expect(await screen.findByLabelText('Password', { selector: 'input' })).toHaveAttribute(
        'placeholder',
        'Saved',
      );
      expect(screen.getByRole('combobox', { name: 'Address' })).toHaveTextContent(
        'https://russian-mirror.example/',
      );
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

      await user.click(screen.getByRole('switch', { name: 'Enabled' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => {
        expect(changeIndexer).toHaveBeenCalled();
      });

      const [, change] = changeIndexer.mock.calls[0] ?? [];

      expect(change?.settings).toEqual({ freeleech: true, username: 'ada' });
    });

    it('shows the captcha a try meets, and sends what was typed with the next try', async () => {
      tryIndexer.mockResolvedValueOnce({
        value: {
          isWorking: false,
          problem: verbatimMessage('Enter the characters in the image to log in'),
          problemCode: null,
          capabilities: null,
          captcha: { image: 'data:image/png;base64,AQID' },
        },
        refusal: null,
      });

      const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

      openSite();

      await screen.findByText('A Russian tracker');
      await user.click(screen.getByRole('button', { name: 'Test' }));

      expect(await screen.findByRole('img', { name: 'Captcha image' })).toHaveAttribute(
        'src',
        'data:image/png;base64,AQID',
      );

      await user.type(screen.getByRole('textbox', { name: 'Captcha text' }), 'x7k2');
      await user.click(screen.getByRole('button', { name: 'Test' }));

      await waitFor(() => {
        expect(tryIndexer.mock.calls.at(-1)?.[0].settings?.['CAPTCHA']).toBe('x7k2');
      });
      expect(await screen.findByText('Connected. Can search movie.')).toBeInTheDocument();
    });

    it('says so when the site’s definition has left the catalogue', async () => {
      fetchDefinition.mockRejectedValue(new Error('gone'));

      openSite(KEPT_SITE);

      expect(
        await screen.findByText('This indexer’s definition is no longer in the catalogue.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    });

    it('says what the dialog is for while the definition is read', () => {
      fetchDefinition.mockReturnValue(new Promise(() => undefined));

      openSite();

      expect(screen.getByText('Loading indexer settings…')).toBeInTheDocument();
    });
  });

  it('opens on a generic kind chosen from the catalogue', () => {
    renderInAnAddress(
      <IndexerDialog
        isOpen
        indexer={null}
        start={{ kind: 'newznab' }}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Kind' })).toHaveTextContent('Newznab');
  });
});
