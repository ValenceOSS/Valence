import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aCatalogueTitle } from '@ValenceClient/testing/aCatalogueTitle';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { RequestableResults } from './RequestableResults';
import type { DiscoverFound } from '@ValenceClient/requests/useDiscoverSearch';

const found = vi.hoisted((): { now: DiscoverFound | null } => ({ now: null }));

vi.mock('@ValenceClient/requests/useDiscoverSearch', () => ({
  useDiscoverSearch: () => found.now,
}));

const NOTHING: DiscoverFound = {
  films: [],
  shows: [],
  artists: [],
  books: [],
  count: 0,
  isPending: false,
  problem: null,
};

beforeEach(() => {
  found.now = NOTHING;
});

describe('RequestableResults', () => {
  it('shows what can be asked for under its own heading, and opens what is chosen', async () => {
    const onAsk = vi.fn();

    found.now = {
      ...NOTHING,
      films: [aCatalogueTitle({ title: 'Dune', id: '438631' })],
      count: 1,
    };

    renderInAnAddress(<RequestableResults query="dune" onAsk={onAsk} />);

    expect(screen.getByRole('heading', { name: 'Available to request' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Dune, 2021/ }));

    expect(onAsk).toHaveBeenCalledWith('film:438631');
  });

  it('holds the shape of what is coming while the catalogues are still being searched', () => {
    found.now = { ...NOTHING, isPending: true };

    renderInAnAddress(<RequestableResults query="dune" onAsk={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Available to request' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Searching' })).toBeInTheDocument();
  });

  it('keeps the shape of the kinds still coming beside those that have arrived', () => {
    found.now = {
      ...NOTHING,
      artists: [aCatalogueTitle({ kind: 'artist', title: 'Interstellar', id: 'a1' })],
      count: 1,
      isPending: true,
    };

    renderInAnAddress(<RequestableResults query="interstellar" onAsk={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Artists' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Searching' })).toBeInTheDocument();
  });

  it('draws nothing where the catalogues have nothing to ask for', () => {
    const { container } = renderInAnAddress(<RequestableResults query="dune" onAsk={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('draws nothing where what was found is of none of the kinds being looked for', () => {
    found.now = {
      ...NOTHING,
      films: [aCatalogueTitle({ title: 'Dune', id: '438631' })],
      count: 1,
    };

    const { container } = renderInAnAddress(
      <RequestableResults query="dune" kinds={new Set(['books'])} onAsk={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RequestableResults.displayName).toBe('RequestableResults');
  });
});
