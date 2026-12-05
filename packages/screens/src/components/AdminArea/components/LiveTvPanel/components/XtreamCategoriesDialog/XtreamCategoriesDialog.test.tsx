import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { XtreamCategoriesDialog } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamCategoriesDialog/XtreamCategoriesDialog';
import type { LiveSource } from '@ValenceContracts/schemas/LiveTv';

const readXtreamSourceCategories = vi.hoisted(() => vi.fn());
const changeLiveSource = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/readXtreamSourceCategories', () => ({ readXtreamSourceCategories }));
vi.mock('@ValenceClient/live/changeLiveSource', () => ({ changeLiveSource }));

const SOURCE: LiveSource = {
  id: '6b1f0000-0000-4000-8000-000000000001',
  name: 'Provider',
  kind: 'xtream',
  address: 'http://line.example.com',
  guideUrl: null,
  logoUrl: null,
  hasPicture: false,
  channelCount: 10,
  refreshedAt: null,
  problem: null,
  username: 'someone',
  categoryIds: ['1'],
  account: { status: 'active', expiresAt: null, maxConnections: 2, activeConnections: null },
  userAgent: null,
  streamFormat: 'ts',
};

const CATEGORIES = {
  account: { status: 'active', expiresAt: null, maxConnections: 2, activeConnections: null },
  categories: [
    { id: '1', name: 'UK | News', channelCount: 10, isAdult: false },
    { id: '2', name: 'UK | Sport', channelCount: 12, isAdult: false },
  ],
  chosen: ['1'],
};

const drawn = () => {
  const onClose = vi.fn();
  const onChanged = vi.fn();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <XtreamCategoriesDialog source={SOURCE} onClose={onClose} onChanged={onChanged} />
    </QueryClientProvider>,
  );

  return { onClose, onChanged };
};

describe('XtreamCategoriesDialog', () => {
  beforeEach(() => {
    readXtreamSourceCategories.mockReset();
    changeLiveSource.mockReset();
  });

  it('starts with the categories the source keeps ticked, and saves a new choice', async () => {
    readXtreamSourceCategories.mockResolvedValue({ value: CATEGORIES, refusal: null });
    changeLiveSource.mockResolvedValue({
      value: { ...SOURCE, channelCount: 22, isAdult: false },
      refusal: null,
    });
    const { onChanged, onClose } = drawn();

    expect(await screen.findByRole('checkbox', { name: /UK \| News/ })).toBeChecked();
    expect(screen.getByText('Account active · 2 streams at once')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: /UK \| Sport/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalled();
    });
    expect(changeLiveSource).toHaveBeenCalledWith(SOURCE.id, { categoryIds: ['1', '2'] });
    expect(onClose).toHaveBeenCalled();
  });

  it('ticks every category for a source that keeps them all', async () => {
    readXtreamSourceCategories.mockResolvedValue({
      value: { ...CATEGORIES, chosen: null },
      refusal: null,
    });
    drawn();

    expect(await screen.findByRole('checkbox', { name: /UK \| Sport/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /UK \| News/ })).toBeChecked();
  });

  it('will not save a choice of no categories', async () => {
    readXtreamSourceCategories.mockResolvedValue({ value: CATEGORIES, refusal: null });
    drawn();

    await userEvent.click(await screen.findByRole('checkbox', { name: /UK \| News/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Choose at least one category.');
    expect(changeLiveSource).not.toHaveBeenCalled();
  });

  it('says why the provider could not list its categories', async () => {
    readXtreamSourceCategories.mockResolvedValue({
      value: null,
      refusal: { message: 'The provider says this account has expired.' },
    });
    drawn();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The provider says this account has expired.',
    );
  });
});
