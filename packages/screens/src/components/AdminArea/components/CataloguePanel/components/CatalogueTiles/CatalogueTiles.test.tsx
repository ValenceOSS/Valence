import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CatalogueTiles } from './CatalogueTiles';

const COUNTS = {
  library: 4,
  downloading: 1,
  queued: 0,
  missing: 0,
  toApprove: 2,
  failed: 0,
  gone: 0,
  notFollowed: 3,
};

describe('CatalogueTiles', () => {
  it('shows every status something stands at, with its count, and everything', () => {
    render(<CatalogueTiles counts={COUNTS} total={10} value="all" onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Everything\s*10/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: /To approve\s*2/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.queryByRole('button', { name: /Failed/ })).not.toBeInTheDocument();
  });

  it('keeps the status chosen even once nothing stands at it', () => {
    render(<CatalogueTiles counts={COUNTS} total={10} value="failed" onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Failed\s*0/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('says the status chosen', async () => {
    const onChange = vi.fn();

    render(<CatalogueTiles counts={COUNTS} total={10} value="all" onChange={onChange} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Not followed/ }));

    expect(onChange).toHaveBeenCalledWith('notFollowed');
  });

  it('leaves every count quiet, the mark beside it saying where the titles stand', () => {
    render(
      <CatalogueTiles
        counts={{ ...COUNTS, failed: 5 }}
        total={15}
        value="all"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText('5').closest('.v-badge')).toHaveAttribute('data-tone', 'quiet');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CatalogueTiles.displayName).toBe('CatalogueTiles');
  });

  it('brightens the count of the status chosen, so it reads on the choice it sits in', () => {
    render(<CatalogueTiles counts={COUNTS} total={15} value="failed" onChange={vi.fn()} />);
    const chosen = screen.getByRole('button', { pressed: true });
    const everything = screen.getByRole('button', { name: /Everything/ });

    expect(within(chosen).getByText('0').closest('.v-badge')).toHaveAttribute(
      'data-tone',
      'contrast',
    );
    expect(within(everything).getByText('15').closest('.v-badge')).toHaveAttribute(
      'data-tone',
      'quiet',
    );
  });
});
