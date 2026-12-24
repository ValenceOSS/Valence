import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { TitlesRow } from './TitlesRow';

const BLOCKED = say('phone.theAccount.parentalControls.blockedTitles');

describe('TitlesRow', () => {
  it('says which titles it opens and how many there are', () => {
    render(<TitlesRow title={BLOCKED} count={3} onOpen={vi.fn()} />);

    const row = screen.getByRole('button', { name: new RegExp(BLOCKED, 'u') });

    expect(screen.getByText(BLOCKED)).toBeInTheDocument();
    expect(row).toHaveTextContent(sayCount('common.count.titles', 3));
  });

  it('says one title as one', () => {
    render(<TitlesRow title={BLOCKED} count={1} onOpen={vi.fn()} />);

    expect(screen.getByRole('button', { name: new RegExp(BLOCKED, 'u') })).toHaveTextContent(
      sayCount('common.count.titles', 1),
    );
  });

  it('says none where there are none', () => {
    render(<TitlesRow title={BLOCKED} count={0} onOpen={vi.fn()} />);

    expect(screen.getByRole('button', { name: new RegExp(BLOCKED, 'u') })).toHaveTextContent(
      sayCount('common.count.titles', 0),
    );
  });

  it('leaves the count off while the titles are being read', () => {
    render(<TitlesRow title={BLOCKED} count={null} onOpen={vi.fn()} />);

    expect(screen.getByRole('button', { name: BLOCKED })).toBeInTheDocument();
    expect(screen.queryByText(sayCount('common.count.titles', 0))).not.toBeInTheDocument();
  });

  it('opens the page when pressed', async () => {
    const onOpen = vi.fn();
    const actor = userEvent.setup();

    render(<TitlesRow title={BLOCKED} count={2} onOpen={onOpen} />);

    await actor.click(screen.getByRole('button', { name: new RegExp(BLOCKED, 'u') }));

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TitlesRow.displayName).toBe('TitlesRow');
  });
});
