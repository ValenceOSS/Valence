import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RecordingList } from './RecordingList';
import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';

const MATCH: AudiobookMatch = {
  source: 'audible',
  id: 'B000000001',
  asin: 'B000000001',
  title: 'The Long Way Home',
  subtitle: 'A Novel',
  authors: ['Ada Writer'],
  narrators: ['Sam Reader'],
  series: { name: 'Roads', position: 2 },
  year: 2020,
  runtimeSeconds: 36_000,
  language: 'English',
  publisher: 'Big House',
  coverUrl: 'https://images.example/cover.jpg',
  isAbridged: false,
};

describe('RecordingList', () => {
  it('shows who wrote and reads each recording, its series, and that it lasts as long as the files', () => {
    render(<RecordingList matches={[MATCH]} filesSeconds={36_200} onChoose={vi.fn()} />);

    const row = screen.getByRole('button', { name: 'The Long Way Home' });

    expect(row).toHaveTextContent('The Long Way Home: A Novel');
    expect(row).toHaveTextContent('Ada Writer · Read by Sam Reader');
    expect(row).toHaveTextContent('Audible · Roads #2 · 2020 · English · Big House');
    expect(row).toHaveTextContent('Same length');
    expect(screen.getByText('Your files last 10 h 3 min')).toBeInTheDocument();
  });

  it('says how much longer or shorter a recording of another length is, and marks an abridged one', () => {
    render(
      <RecordingList
        matches={[{ ...MATCH, runtimeSeconds: 18_000, isAbridged: true }]}
        filesSeconds={36_000}
        onChoose={vi.fn()}
      />,
    );

    expect(screen.getByText('5 h shorter')).toBeInTheDocument();
    expect(screen.getByText('Abridged')).toBeInTheDocument();
  });

  it('says which recording was chosen', async () => {
    const onChoose = vi.fn();

    render(<RecordingList matches={[MATCH]} filesSeconds={null} onChoose={onChoose} />);
    await userEvent.click(screen.getByRole('button', { name: 'The Long Way Home' }));

    expect(onChoose).toHaveBeenCalledWith(MATCH);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RecordingList.displayName).toBe('RecordingList');
  });
});
