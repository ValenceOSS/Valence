import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { CorrectionPicker } from './CorrectionPicker';

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: vi.fn() }));
vi.mock('@ValenceLabs/core/components/Toast/worked', () => ({ worked: vi.fn() }));

type Match = { id: string; name: string };

const MATCH: Match = { id: 'a1', name: 'The Black Parade' };

const picker = (overrides: Partial<Parameters<typeof CorrectionPicker<Match>>[0]> = {}) => {
  const props = {
    title: 'The Black Parade',
    detail: 'Choose the album these files are.',
    searchLabel: 'Album',
    startingQuery: 'Black Parade',
    search: vi.fn(() => Promise.resolve([MATCH])),
    drawMatches: (matches: Match[], busyId: string | null, choose: (match: Match) => void) => (
      <ul>
        {matches.map((match) => (
          <li key={match.id}>
            <button
              type="button"
              data-busy={busyId === match.id}
              onClick={() => {
                choose(match);
              }}
            >
              {match.name}
            </button>
          </li>
        ))}
      </ul>
    ),
    keyOf: (match: Match) => match.id,
    choose: vi.fn(() => Promise.resolve(null)),
    forget: vi.fn(() => Promise.resolve(null)),
    onChanged: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };

  render(<CorrectionPicker {...props} />);

  return props;
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('CorrectionPicker', () => {
  it('searches the name it was given as it opens', async () => {
    const props = picker();

    expect(screen.getByLabelText('Album')).toHaveValue('Black Parade');
    expect(await screen.findByRole('button', { name: 'The Black Parade' })).toBeInTheDocument();
    expect(props.search).toHaveBeenCalledWith('Black Parade');
  });

  it('searches again under a name typed instead', async () => {
    const props = picker();

    await screen.findByRole('button', { name: 'The Black Parade' });
    await userEvent.clear(screen.getByLabelText('Album'));
    await userEvent.type(screen.getByLabelText('Album'), 'Danger Days', { delay: null });
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(props.search).toHaveBeenLastCalledWith('Danger Days');
    });
  });

  it('says when nothing came back', async () => {
    picker({ search: vi.fn(() => Promise.resolve([])) });

    expect(await screen.findByText('No results for that name.')).toBeInTheDocument();
  });

  it('says why it could not search, rather than that nothing came back', async () => {
    picker({
      search: vi.fn(() =>
        Promise.resolve({
          problem: 'MusicBrainz is limiting how often Valence can ask. Try again in a minute.',
        }),
      ),
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'MusicBrainz is limiting how often Valence can ask. Try again in a minute.',
    );
    expect(screen.queryByText('No results for that name.')).not.toBeInTheDocument();
  });

  it('will not search for nothing', async () => {
    picker();

    await userEvent.clear(screen.getByLabelText('Album'));

    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
  });

  it('records a choice, says so and closes', async () => {
    const props = picker();

    await userEvent.click(await screen.findByRole('button', { name: 'The Black Parade' }));

    await waitFor(() => {
      expect(props.onClose).toHaveBeenCalled();
    });
    expect(props.choose).toHaveBeenCalledWith(MATCH);
    expect(props.onChanged).toHaveBeenCalled();
    expect(worked).toHaveBeenCalledWith('Match updated.');
  });

  it('says why a choice could not be kept and stays open', async () => {
    const props = picker({
      choose: vi.fn(() => Promise.resolve('The catalogue is not answering.')),
    });

    await userEvent.click(await screen.findByRole('button', { name: 'The Black Parade' }));

    await waitFor(() => {
      expect(failed).toHaveBeenCalledWith('The catalogue is not answering.');
    });
    expect(props.onClose).not.toHaveBeenCalled();
    expect(props.onChanged).not.toHaveBeenCalled();
  });

  it('forgets an earlier choice so the files are read again', async () => {
    const props = picker();

    await userEvent.click(screen.getByRole('button', { name: 'Use metadata from files' }));

    await waitFor(() => {
      expect(props.onClose).toHaveBeenCalled();
    });
    expect(props.forget).toHaveBeenCalled();
    expect(worked).toHaveBeenCalledWith(
      'It will use the details from its files after the next scan.',
    );
  });

  it('says why an earlier choice could not be forgotten', async () => {
    const props = picker({ forget: vi.fn(() => Promise.resolve('Nothing was corrected.')) });

    await userEvent.click(screen.getByRole('button', { name: 'Use metadata from files' }));

    await waitFor(() => {
      expect(failed).toHaveBeenCalledWith('Nothing was corrected.');
    });
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('draws nothing while closed, and searches nothing', () => {
    const props = picker({ title: null });

    expect(screen.queryByLabelText('Album')).not.toBeInTheDocument();
    expect(props.search).not.toHaveBeenCalled();
  });
});
